sap.ui.define([
    "sap/fe/test/JourneyRunner",
	"siteanduserappui/test/integration/pages/locationProjectionList",
	"siteanduserappui/test/integration/pages/locationProjectionObjectPage"
], function (JourneyRunner, locationProjectionList, locationProjectionObjectPage) {
    'use strict';

    var runner = new JourneyRunner({
        launchUrl: sap.ui.require.toUrl('siteanduserappui') + '/test/flpSandbox.html#siteanduserappui-tile',
        pages: {
			onThelocationProjectionList: locationProjectionList,
			onThelocationProjectionObjectPage: locationProjectionObjectPage
        },
        async: true
    });

    return runner;
});

