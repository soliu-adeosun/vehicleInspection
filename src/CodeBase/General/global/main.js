var MainApplication = new MainStartPoint();
var customWorkflowEngine;
var CurrentUserProperties = {};

var configProperties = {
  restrictedlinks: [],
};

var configPropertiesRoot = {
  restrictedlinks: [],
};

var speedctxRoot;
var globalDefinitions;
var rsBAContext;
var popContext;
var viContext;

var dependencyState = {
  userLoaded: false,
  configLoaded: false,
  groupChecksStarted: false,
};

function MainStartPoint() {
  this.url = window.location.href;
  this.notyf = new Notyf({
    duration: 5000,
    //dismissible: true,
    position: {
      x: "right", // 'left' or 'right'
      y: "top", // 'top' or 'bottom'
    },
    types: [
      {
        type: "black",
        background: "black",
        icon: {
          className: "material-icons",
          tagName: "i",
          text: "info", // optional icon
        },
        duration: 3000,
      },
    ],
  });
  this.profilephoto = `/_layouts/15/userphoto.aspx?size=M&accountname=`;
  this.profilephotoLarge = `/_layouts/15/userphoto.aspx?size=L&accountname=`;
  this.messageTemplate = {};
  this.cachedState = {
    mode: false,
    pageStateCall: null,
    reportAdmin: false,
    isWorkflowActor: false,
    workflowActors: {},
    isAdmin: false,
    isReportAdmin: false,
    ipaddress: "",
    departments: [],
    hods: {},
    currentUserIsHod: {
      auth: false,
      department: "",
    },
  };
  this.staffDetails = {};
  this.staffList = [];

  this.AuditDetails = {};
  this.AuditList = [];

  this.configuredTaskMembers = {};
  this.isUserAnActor = false;
  this.isPureHOD = false;

  this.NewRequestComponent = {};
  this.DashboardComponent = {};
  this.ApproveRequestComponent = {};
  this.ViewRequestComponent = {};
  this.ReportComponent = {};

  this.CurrentPageSubmitFunction = null;
  this.inspectionItems = [];
  this.processes = [];
  // this.procedures = [];

  this.auditNavigationClicks = function (clicklocation) {
    globalDefinitions.AuditLogManager_SaveLog({
      Action: `Authorized accessed ${clicklocation}`,
      Message: `user visited the ${clicklocation} at ${$spcontext.stringnifyDate({ format: "dd/mm/yy", includeTime: true })}`,
    });
  };
}

function whenLayoutLoaded() {
  //load view port to enable page to be mobile responsive
  $("head").append(
    `<meta name="viewport" content="width=device-width, initial-scale=1">`,
  );
  //============================================================================================
  $spcontext.loadSPDependencies(function () {
    var dependenciesCount = 0;
    var expectedDepenciesCount = 9;
    // speedctxRoot = new Speed();
    globalDefinitions = new GlobalDefinitionsManager();

    globalDefinitions.callLoader();

    window.globalProp
      .getClientIP()
      .then((response) => {
        MainApplication.cachedState.ipaddress = response;
        checkAppDependency();
      })
      .catch((error) => {
        checkAppDependency();
      });

    $spcontext.currentUserDetails((user) => {
      // console.log("User loaded");
      CurrentUserProperties.email = user.get_email();
      CurrentUserProperties.email = CurrentUserProperties.email.toLowerCase();
      CurrentUserProperties.login = CurrentUserProperties.email;
      CurrentUserProperties.title = user.get_title();

      var nameParts = $.trim(CurrentUserProperties.title).split(/\s+/);
      var initials = "";
      var shortName = "";

      if (nameParts.length > 0) {
        initials = nameParts[0].charAt(0).toUpperCase();

        if (nameParts.length > 1) {
          initials += nameParts[1].charAt(0).toUpperCase();
          shortName =
            nameParts[0] + " " + nameParts[1].charAt(0).toUpperCase() + ".";
        } else {
          shortName = nameParts[0];
        }
      }

      // store if you want to reuse elsewhere
      CurrentUserProperties.initials = initials;
      CurrentUserProperties.shortName = shortName;

      // $(".user-name").text(CurrentUserProperties.shortName);
      // $("#userinitials").text(initials).attr("title", shortName);

      dependencyState.userLoaded = true;
      tryRunGroupChecks();
      checkAppDependency();
    });

    $spcontext.getItem(
      "Configuration",
      $spcontext.camlBuilder(),
      function (configObjects) {
        var listEnumerator = configObjects.getEnumerator();
        while (listEnumerator.moveNext()) {
          var settingType = listEnumerator
            .get_current()
            .get_item("SettingType");
          var configObj = {};
          configObj.title = listEnumerator.get_current().get_item("Title");
          configObj.setting = listEnumerator.get_current().get_item("Setting");
          if (settingType == "Restricted") {
            configPropertiesRoot.restrictedlinks.push(configObj);
          } else {
            configPropertiesRoot[configObj.title] = configObj;
          }
        }

        rsBAContext = new Speed(configPropertiesRoot.POPCONTEXT.setting);
        popContext = new Speed(configPropertiesRoot.REALPOPCONTEXT.setting);

        // speedctxRoot = new Speed(
        //   configPropertiesRoot.AUDITLINEMANAGER_VI_FIURL.setting,
        // );
        viContext = new Speed(configPropertiesRoot.VIURL.setting);

        // testContext = new Speed("/sites");
        viContext.errorHandler = globalDefinitions.errorHandler;

        dependencyState.configLoaded = true;
        tryRunGroupChecks();

        viContext.getItem(
          "Configuration",
          viContext.camlBuilder(),
          function (configObjects) {
            var listEnumerator = configObjects.getEnumerator();
            while (listEnumerator.moveNext()) {
              var settingType = listEnumerator
                .get_current()
                .get_item("SettingType");
              var configObj = {};
              configObj.title = listEnumerator.get_current().get_item("Title");
              configObj.setting = listEnumerator
                .get_current()
                .get_item("Setting");
              if (settingType == "Restricted") {
                configProperties.restrictedlinks.push(configObj);
              } else {
                configProperties[configObj.title] = configObj;
              }
            }

            globalDefinitions.stageDefinitions.workflowcode =
              configProperties.WORKFLOWCODE.setting;
            globalDefinitions.stageDefinitions.workflow =
              configProperties.WORKFLOWNAME.setting;

            $("#auditmanagementversion").text(
              configProperties.NCVERSION.setting,
            );
            $("#versioneffectivedate").text(
              configProperties.VERSIONEFFECTIVEDATE.setting,
            );
            $("#auditmanagementversionMobile").text(
              configProperties.NCVERSION.setting,
            );
            $("#versioneffectivedateMobile").text(
              configProperties.VERSIONEFFECTIVEDATE.setting,
            );

            checkAppDependency();
          },
        );

        var basicQuery = [
          {
            ascending: "TRUE", //ascending or descending
            orderby: "Title", //Column Name to order by
          },
        ];

        viContext.getItem(
          "InspectionItems",
          viContext.camlBuilder(basicQuery),
          function (_spMeta) {
            var listEnumerator = _spMeta.getEnumerator();
            MainApplication.inspectionItems = [];
            while (listEnumerator.moveNext()) {
              var title = listEnumerator.get_current().get_item("Title");
              MainApplication.inspectionItems.push(title);
            }
            checkAppDependency();
          },
        );

        var vehicleQuery = [
            {
                ascending: "TRUE",
                orderby: "Title"
            }
        ];

        viContext.getItem(
            "Vehicles",
            viContext.camlBuilder([vehicleQuery]),
            function (_spMeta) {

                MainApplication.vehicles = [];

                var listEnumerator = _spMeta.getEnumerator();

                while (listEnumerator.moveNext()) {

                    var currentItem = listEnumerator.get_current();

                    var title = $spcontext.checkNull(
                        currentItem.get_item("Title")
                    );

                    var registeration = $spcontext.checkNull(
                        currentItem.get_item("Registeration")
                    );

                    var licenseplate = $spcontext.checkNull(
                        currentItem.get_item("LicensePlate")
                    );

                    MainApplication.vehicles.push({
                        ID: currentItem.get_id(),
                        Title: title,
                        Registeration: registeration,
                        LicensePlate: licenseplate
                    });
                }


                checkAppDependency();
            }
        );

        // Drivers list (Title only)
        var driversQuery = [
            {
                ascending: "TRUE",
                orderby: "Title"
            }
        ];

        viContext.getItem(
            "Drivers",
            viContext.camlBuilder([driversQuery]),
            function (_spMeta) {
                MainApplication.drivers = [];

                var listEnumerator = _spMeta.getEnumerator();

                while (listEnumerator.moveNext()) {
                    var currentItem = listEnumerator.get_current();
                    var title = $spcontext.checkNull(
                        currentItem.get_item("Title")
                    );
                    var id = currentItem.get_id();

                    MainApplication.drivers.push({
                        ID: id,
                        Title: title
                    });
                }

                checkAppDependency();
            }
        );

        // runGroupChecks();

        // var basicQuery = [
        //   {
        //     ascending: "TRUE",  //ascending or descending
        //     orderby: "Title", //Column Name to order by
        //   }
        // ];

        var employeeInfoColumns = [
          "ID",
          "Title",
          "EMAIL_x0020_ADDRESS",
          "DESIGNATION",
          "SUPERVISOR",
          "PERSONAL_x0020_NUMBER",
          "DEPARTMENT",
          "EID",
          "D_x002e_O_x002e_E_x0020__x002f__",
          "Job_x0020_Role",
          "Active",
          "HOD",
          "HOD_x0020_EMAIL",
        ];

        rsBAContext.getListToItems(
          "Staff List",
          [
            {
              orderby: "ID",
              ascending: "FALSE",
            },
            {
              operator: "Eq",
              field: "Active",
              type: "Text",
              val: "Yes",
            },
          ],
          {
            ignoreThreshold: false,
            data: employeeInfoColumns,
            merge: false,
          },
          false,
          function (item) {
            // Transform item to use new field names
            const transformedItem = {
              ID: item.ID || "",
              Title: item.Title || "",
              Email: item.EMAIL_x0020_ADDRESS || "",
              Designation: item.DESIGNATION || "",
              Supervisor: item.SUPERVISOR || "",
              PersonalNumber: item.PERSONAL_x0020_NUMBER || "",
              Department: item.DEPARTMENT || "",
              EmployeeId: item.EID || "",
              DateOfEmployment: item.D_x002e_O_x002e_E_x0020__x002f__ || "",
              JobRole: item.Job_x0020_Role || "",
              Active: item.Active || "",
              Hod: item.HOD || "",
              HodEmail: item.HOD_x0020_EMAIL || "",
            };

            if (transformedItem.Email !== "") {
              if (
                typeof MainApplication.staffDetails[
                  transformedItem.Email.toLowerCase()
                ] === "undefined"
              ) {
                MainApplication.staffDetails[
                  transformedItem.Email.toLowerCase()
                ] = transformedItem;
                MainApplication.staffList.push(transformedItem);
              }
            }

            return transformedItem;
          },
          function (items) {
            MainApplication.staffList = items;
            checkAppDependency();
          },
        );
      },
    );

    function checkAppDependency() {
      dependenciesCount++;
      if (dependenciesCount === expectedDepenciesCount) {
        console.log("Dependency count: ", dependenciesCount);
        console.log("Expected Dependencies: ", expectedDepenciesCount);
        globalDefinitions.AuditLogManager_SaveLog({
          Action: `Logged into/Opened Vehicle Inspection application`,
          Message: `user logged in to application at ${$spcontext.stringnifyDate({ format: "dd/mm/yy", includeTime: true })}`,
        });

        const userEmail = CurrentUserProperties.email?.toLowerCase();
        const pp = MainApplication.profilephoto + userEmail;

        if (userEmail) {
          // $(".user-name").text(CurrentUserProperties.shortName || "");
          $("#currentusername").text(CurrentUserProperties.shortName || "");
          // $(".av").text(CurrentUserProperties.shortName || "");
          $(".user-role").text(
            MainApplication.staffDetails[userEmail].Department || "",
          );
          $(".user-avatar").attr(
            "src",
            pp ||
              `https://placehold.co/120x120/8B5CF6/FFFFFF?text=${CurrentUserProperties.initials}`,
          );
          // $(".top-avatar-img").attr("src", pp || `https://placehold.co/120x120/8B5CF6/FFFFFF?text=${CurrentUserProperties.initials}`);
        }

        if (MainApplication.isUserAnActor) {
          $("#adminView").show();
          // $(".reviewNav").show();
          // $(".newNCNav").show();
          // $(".newNCNavMobile").show();
        }

        $spcontext.errorHandler = globalDefinitions.errorHandler;
        MainApplication.cachedState.mode = true;
        MainApplication.cachedState.pageStateCall();
      }
    }

    function runGroupChecks() {
      if (!CurrentUserProperties.email)
        return;

      $spcontext.isUserMemberOfGroup(
        [
          configPropertiesRoot.LINEMANAGER_VI_FI.setting,
          configPropertiesRoot.CEO.setting,
          configPropertiesRoot.REPORTADMIN_VI_FI.setting,
          configPropertiesRoot.HOD.setting,
        ],
        { email: CurrentUserProperties.email, groupEmails: true },
        function (isUserMember, groupUserProperties) {
          MainApplication.isUserAnActor = isUserMember || false;
          MainApplication.configuredTaskMembers = groupUserProperties || {};

          const isInHOD =
            groupUserProperties[configPropertiesRoot.HOD.setting]?.belongs ||
            false;
          const isInManagement =
            groupUserProperties[configPropertiesRoot.LINEMANAGER_VI_FI.setting]
              ?.belongs || false; // adjust key if needed
          const isInCEO =
            groupUserProperties[configPropertiesRoot.CEO.setting]?.belongs ||
            false; // adjust key
          const isInReportAdmin =
            groupUserProperties[configPropertiesRoot.REPORTADMIN_VI_FI.setting]
              ?.belongs || false; // adjust key

          MainApplication.isPureHOD =
            isInHOD && !isInManagement && !isInCEO && !isInReportAdmin;
          checkAppDependency();
        },
      );

      $spcontext.isCurrentUserMemberOfGroup(
        configPropertiesRoot.REPORTADMIN_VI_FI.setting,
        function (isAdmin) {
          MainApplication.cachedState.isReportAdmin = isAdmin || false;
          checkAppDependency();
        },
      );
    }

    function tryRunGroupChecks() {
      console.log("Trying to run group checks...");
      if (
        dependencyState.userLoaded &&
        dependencyState.configLoaded &&
        !dependencyState.groupChecksStarted
      ) {
        dependencyState.groupChecksStarted = true;
        runGroupChecks();
      }
    }
  });
}

MainApplication.reportSyncSearch = function (keyquery, data) {
  if (!keyquery || keyquery.trim().length < 3) {
    return data;
  }

  keyquery = keyquery.trim().toLowerCase();

  return data.filter(
    (item) =>
      item.EmployeeName?.toLowerCase().includes(keyquery) ||
      item.WorkflowRequestID?.toLowerCase().includes(keyquery) ||
      item.Title?.toLowerCase().includes(keyquery) ||
      item.EmployeeDivision?.toLowerCase().includes(keyquery) ||
      item.EmployeeEmail?.toLowerCase().includes(keyquery) ||
      item.Approval_Status?.toLowerCase().includes(keyquery) ||
      item.Current_Approver?.toLowerCase().includes(keyquery) ||
      item.RDC_Status?.toLowerCase().includes(keyquery),
  );
};


MainApplication.buildInspectionTable = function (
    containerId,
    mode = "view",
    data = null
) {
    // Use supplied data, otherwise fall back to retrieved data
    const tableData = data || AppRequest.retrievedtableData;

    if (!Array.isArray(tableData) || tableData.length === 0) {
        console.warn("No inspection data available");
        return;
    }

    // Extract inspection items
    const items = tableData
        .map(entry => Object.keys(entry)[0])
        .filter(Boolean);

    let html = "";

    html += `
        <thead>
            <tr>
                <th>S/N</th>
                <th>Inspection Items</th>
                <th>Status</th>
            </tr>
        </thead>
        <tbody>
    `;

    items.forEach((item, index) => {
        const entry = tableData.find(e => e[item]);

        const status = entry
            ? String(entry[item]).trim()
            : "";

        const statusClass = status.toLowerCase();

        if (mode === "view") {

            html += `
                <tr>
                    <td>${index + 1}</td>

                    <td style="text-align:left;">
                        ${item}
                    </td>

                    <td>
                        <span class="inspection-status ${statusClass}">
                            ${status || "N/A"}
                        </span>
                    </td>
                </tr>
            `;

        } else {

            // Edit Mode
            html += `
                <tr>
                    <td>${index + 1}</td>

                    <td class="inspection-item">
                        ${item}
                    </td>

                    <td class="status-cell">

                        <label class="status-option good">
                            <input
                                type="radio"
                                name="status-${index}"
                                value="Good"
                                class="status-radio"
                                data-item="${item}"
                                ${status.toLowerCase() === "good" ? "checked" : ""}
                            >
                            <span>Good</span>
                        </label>

                        <label class="status-option bad">
                            <input
                                type="radio"
                                name="status-${index}"
                                value="Bad"
                                class="status-radio"
                                data-item="${item}"
                                ${status.toLowerCase() === "bad" ? "checked" : ""}
                            >
                            <span>Bad</span>
                        </label>

                    </td>
                </tr>
            `;
        }
    });

    html += `
        </tbody>
    `;

    const container = document.getElementById(containerId);

    if (container) {
        container.innerHTML = html;
    } else {
        console.error(`Container with id "${containerId}" not found`);
    }
};

whenLayoutLoaded();
