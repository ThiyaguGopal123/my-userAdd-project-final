using {userAdd.SiteRelatedData as db} from '../db/schema';

service userAddService {

    
    @odata.draft.enabled
    entity locationProjection as projection on db.Location;

    entity userProjection     as projection on db.User;

    @readonly
    entity IASUserValueHelp {
        key id    : String;
            name  : String;
            email : String;
    }

    action syncLocation()    returns String; // action for sync button

    action getBTPIAS_Users() returns array of {
        id    : String;
        email : String;
        name  : String;
    }

}
