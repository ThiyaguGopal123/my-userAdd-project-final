namespace userAdd.SiteRelatedData;

using { cuid, managed } from '@sap/cds/common';
entity Location {
    key ID       : String(20);
        ObjectID : String(50);
        Name     : String(100);
        users    : Composition of many User on users.location = $self;
}

entity User : cuid, managed {
    userName  : String(100);
    userEmail : String(100);
    location  : Association to one Location;
}
