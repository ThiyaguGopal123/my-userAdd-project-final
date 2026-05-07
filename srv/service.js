const cds = require('@sap/cds');
const { SELECT, INSERT, UPDATE } = require('@sap/cds/lib/ql/cds-ql');

module.exports = cds.service.impl(async function () {

    const locationAPI = await cds.connect.to('Location_site'); // name must match the edmx file name

    // logic for the 'sync' action button.
    this.on('syncLocation', async (req) => {
        // if(!req.user.is('Admin')) // returns error when the user is not the Admin
        // {
        //     const error = new Error('Access Denied: Only Admins can sync location data.')
        //     error.statusCode = 403;
        //     throw error
        // }

        try {
            const locationDataFromAPI = await locationAPI.run(SELECT.from('LocationCollection')); // entity name which is in the edmx file
            console.log('location data', locationDataFromAPI)

            if (!locationDataFromAPI || locationDataFromAPI.length === 0) {
                return req.warn('No Location Data found from API');
            }

            // final processed data from the API
            const finalData_ofAPI = locationDataFromAPI.map((item) => ({
                ID: item.ID,
                ObjectID: item.ObjectID,
                Name: item.Name
            }));

            let insertedCount = 0;
            let updatedCount = 0;

            for (const record of finalData_ofAPI) {
                const { ID, ObjectID, Name } = record // destructuring the values

                // checking if the record is available in the DB based on ID from the API
                const singleRecord_from_DB = await SELECT.one.from('userAdd.SiteRelatedData.Location').where({ ID: ID })

                // Is there any new record found in the API, i have to insert the record which is not in the DB
                if (!singleRecord_from_DB) {
                    await INSERT.into('userAdd.SiteRelatedData.Location').entries(record);
                    insertedCount++
                }

                else {
                    await UPDATE('userAdd.SiteRelatedData.Location').set({
                        ObjectID: ObjectID,
                        Name: Name
                    }).where({ ID: ID })
                    updatedCount++
                }

            }

            if (insertedCount && !updatedCount) {
                return req.info(`Sync Successful! Total records synced: ${insertedCount}.`)
            }
            else if (insertedCount && updatedCount) {
                return req.info(`Sync Successful! "${insertedCount}" New ${insertedCount > 1 ? 'records' : 'record'} synced.`)
            }
            else if (!insertedCount && updatedCount) {
                return req.info(`No new site found to sync!`)
            }
        }
        catch (error) {
            return req.error(500, `Sync Failed: ${error.message}`);
        }
    })

    // logic triggered when the draft is saved (Create button -> Continue -> Save)
    // this.before('SAVE', 'locationProjection', async (req) => {
    //     // console.log('======= SAVE TRIGGERED =======')

    //     const users = req.data?.users || []

    //     if (users.length === 0) return

    //     const emailSet = new Set()

    //     for (const user of users) {
    //         const { userName, userEmail } = user

    //         if (!userName) {
    //             return req.error(400, 'Please select a user name')
    //         }
    //         if (!userEmail) {
    //             return req.error(400, 'Please enter a user email')
    //         }

    //         // Only check duplicates within the current payload -- means all the record shown in the draft mode
    //         if (emailSet.has(userEmail)) {
    //             return req.error(409, `User with email "${userEmail}" is already assigned to this location!`)
    //         }

    //         emailSet.add(userEmail)
    //     }
    // })

    this.before('SAVE', 'locationProjection', async (req) => {

        const users = req.data?.users || [];
        if (!users.length) return;

        const emailSet = new Set();
        const currentLocationID = req.data?.ID;

        const emails = users.map(u => u.userEmail?.trim().toLowerCase());

        // Logic to check whether there is a useremail which is matched in another location
        const existingUsers = await SELECT.from('userAdd.SiteRelatedData.User').where({ userEmail: { in: emails } });

        // API call logic for getting the BTP-IAS-USERS for checking the entered user is valid and it is selected from OVS
        const BTP_IASUser_API = await cds.connect.to('BTP_IAS_USER_FETCH')
        const response = await BTP_IASUser_API.send({
            method: 'GET',
            path: '?count=100',
            headers: {
                'Accept': 'application/scim+json',
                'Content-Type': 'application/scim+json'
            }
        })
        
        const validIASUsers = response?.Resources?.map((user) => ({
            name: `${user.name?.givenName || ''} ${user.name?.familyName || ''}`.trim() || user.userName || '',
            email: user.emails?.[0]?.value?.trim().toLowerCase() || ''
        })) || []

        for (const user of users) {
            const { userName, userEmail, ID: userID } = user;

            if (!userName) {
                return req.error(400, 'Please select a user name');
            }

            if (!userEmail) {
                return req.error(400, 'Please enter a user email');
            }

            const email = userEmail.trim().toLowerCase();

            // logic for checking, the entered user is valid and selected from the user
            const isValidIASUser = validIASUsers.find(user => user.name.toLowerCase() === userName.trim().toLowerCase() && user.email === email)
            if (!isValidIASUser) 
            {
                return req.error(400, `"${userName}, ${userEmail}", is not a valid user. Please select from the value help.`)
            }

            // Check duplicate in (payload or) all the record shown in the draft mode
            if (emailSet.has(email)) {
                return req.error(409, `User with email "${userEmail}" is already assigned in this location!`);
            }
            emailSet.add(email);

            // Check DB duplicates
            const existingInDB = existingUsers.find(e => e.userEmail.toLowerCase() === email);

            if (existingInDB && existingInDB.ID !== userID) {

                if (existingInDB.location_ID !== currentLocationID) {
                    const otherLocation = await SELECT.one.from('userAdd.SiteRelatedData.Location').where({ ID: existingInDB.location_ID });

                    return req.error(409, `User "${userEmail}" is already assigned to location "${existingInDB?.location_ID ?? 'No-Location_ID'} ( ${otherLocation?.Name || existingInDB.location_ID} )". A user can only be assigned to one location.`);
                }
                else {
                    return req.error(409, `User "${userName}" is already assigned to this location!`);
                }
            }
        }
    });

    // logic for getting the IAS users which supports for the OVS
    this.on('READ', 'IASUserValueHelp', async (req) => {
        try {
            const BTP_IASUser_API = await cds.connect.to('BTP_IAS_USER_FETCH')

            const response = await BTP_IASUser_API.send({
                method: 'GET',
                path: '?count=100',
                headers: {
                    'Accept': 'application/scim+json',
                    'Content-Type': 'application/scim+json'
                }
            })

            if (!response || !response.Resources || response.Resources.length === 0) {
                return []
            }

            let allBTP_IAS_Users = response.Resources.map((user) => ({
                id: user.id || '',
                name: `${user.name?.givenName || ''} ${user.name?.familyName || ''}`.trim()
                    || user.userName || '',
                email: user.emails?.[0]?.value || ''

            }))

            const searchedWord = req.query?.SELECT?.search?.[0]?.val || req.query?.SELECT?.where?.[1]?.val

            if (searchedWord) {
                const lowerCaseOf_SearchedWord = searchedWord.toLowerCase();

                allBTP_IAS_Users = allBTP_IAS_Users.filter((user) =>
                    user.name?.toLowerCase().includes(lowerCaseOf_SearchedWord) ||
                    user.email?.toLowerCase().includes(lowerCaseOf_SearchedWord) ||
                    user.id?.toLowerCase().includes(lowerCaseOf_SearchedWord)
                )
            }

            console.log("All BTP users: ", allBTP_IAS_Users)
            return allBTP_IAS_Users
        }
        catch (error) {
            return req.error(500, `OVS fetch failed: ${error.message}`)
        }
    })


})