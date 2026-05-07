using userAddService as service from '../../srv/service';

annotate service.locationProjection with @(
    UI.FieldGroup #GeneratedGroup: {
        $Type: 'UI.FieldGroupType',
        Data : [
            {
                $Type: 'UI.DataField',
                Label: 'ID',
                Value: ID,
            },
            {
                $Type: 'UI.DataField',
                Label: 'Name',
                Value: Name,
            },
        ],
    },
    UI.Facets: [
        {
            $Type : 'UI.ReferenceFacet',
            ID    : 'GeneratedFacet1',
            Label : 'Location Information',
            Target: '@UI.FieldGroup#GeneratedGroup',
        }, 
        {
            $Type: 'UI.ReferenceFacet',
            ID: 'UsersFacet',
            Label: 'Assigned Users',
            Target : 'users/@UI.LineItem#UsersList',
        }
    ],
    UI.LineItem: [
        {
            $Type: 'UI.DataField',
            Label: 'ID',
            Value: ID,
        },
        {
            $Type: 'UI.DataField',
            Label: 'Name',
            Value: Name,
        },
        {
            $Type : 'UI.DataFieldForAction',
            Action: 'userAddService.EntityContainer/syncLocation',
            Label : 'Synchronize'
        },
    ],
    UI.CreateHidden: true
);

annotate service.locationProjection with {
    ID       @readonly;
    Name     @readonly;
    ObjectID @readonly;
};

annotate service.userProjection with @(
    UI.LineItem #UsersList: [
        {
            $Type: 'UI.DataField',
            Label: 'User Name',
            Value: userName
        },
        {
            $Type: 'UI.DataField',
            Label: 'User Email',
            Value: userEmail
        }
    ],

    UI.FieldGroup #UsersDetails: {
        $Type: 'UI.FieldGroupType',
        Data: [
            {
                $Type: 'UI.DataField',
                Label: 'User Name',
                Value: userName
            },
            {
                $Type: 'UI.DataField',
                Label: 'User Email',
                Value: userEmail
            }
        ]
    },

    UI.Facets: [
        {
            $Type: 'UI.ReferenceFacet',
            Label: 'User Details',
            Target: '@UI.FieldGroup#UsersDetails'
        }
    ],

    UI.CreateHidden: false,
    UI.UpdateHidden: true,
    UI.DeleteHidden: false,

    Capabilities.UpdateRestrictions: {
        Updatable: false
    }
);

annotate service.userProjection with {
    userName @(
        Core.Immutable: true,
        Common.Label: 'User Name',
        Common.FieldControl: #Mandatory,
        Common.ValueList: {
            $Type         : 'Common.ValueListType',
            CollectionPath: 'IASUserValueHelp',
            Parameters    : [
                 {
                    $Type            : 'Common.ValueListParameterIn',  
                    LocalDataProperty: userName,
                    ValueListProperty: 'name',
                },
                {
                    $Type            : 'Common.ValueListParameterOut',
                    LocalDataProperty: userName,
                    ValueListProperty: 'name',
                },
                {
                    $Type            : 'Common.ValueListParameterOut',
                    LocalDataProperty: userEmail,
                    ValueListProperty: 'email',
                },
            ],
        },
        Common.ValueListWithFixedValues: false, // this turns the selection as normal 'select', if it true. If not means, it becomes OVS
    );

    userEmail @(
        Core.Immutable: true,
        Common.Label: 'User Email',
        Common.FieldControl: #Mandatory,
    );
};


