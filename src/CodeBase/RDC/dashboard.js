loadDashboardComponent = function () {
  if (MainApplication.cachedState.mode) {
    whenDashboardDependeciesLoaded();
  } else {
    MainApplication.cachedState.pageStateCall = loadDashboardComponent;
  }
};

var AppRequest;

var customWorkflowEngine;

MainApplication.DashboardComponent.ApplicationDetails = function () {
  this.url = window.location.href;
  this.itemId = null;
  this.mode = null;
  this.requestDetails = {};
  this.Attachments = [];
  this.FileUrls = {};
  this.FolderUrl = "";
  this.AttachmentLoader = {};
  this.messageTemplate = {};
  this.feedback = false;
  this.approverComments = "";
  this.transactionHistory = [];
  this.defaultStage = "AA0";
  this.returned = null;
  this.sectionArr = [];
  this.sections = {};
  this.finalrating = [];
  this.questionSetCounter = 0;
  this.groupProperties = {};
  this.nonConformanceCounter = 1;
};

whenDashboardDependeciesLoaded = function () {
  globalDefinitions.callLoader();
  globalDefinitions.extendStages();
  globalDefinitions.sortResponse();
  AppRequest = new MainApplication.DashboardComponent.ApplicationDetails();
  AppRequest.pendingItems = [];
  AppRequest.myItems = [];
  // MainApplication.getNCOnQueue();
  customWorkflowEngine = new WorkflowManagerEngine(CurrentUserProperties);
  viContext.DataForTable.tablecontentId = "speed-data-table";
  viContext.DataForTable.pagesize = 20;
  viContext.DataForTable.paginateSize = 5;
  viContext.DataForTable.modifyTR = false;
  viContext.DataForTable.context = viContext;
  viContext.DataForTable.paginationbId = "myrequestpagination";
  viContext.DataForTable.paginationuId = "toppagination";
  viContext.DataForTable.propertiesHandler = {
        "Date": function (valueToEva) {
            return $spcontext.stringnifyDate({
                value: valueToEva.Date,
                includeTime: false,
                format: "dd/mm/yy"
            });
        },
        "Mileage": function (valueToEva) {
            return valueToEva.Mileage + "Kms";
        },
        "Title": function (valueToEva) {
            var viewStr = `
                <a href="#/viewrequest?itemId=${valueToEva.WorkflowRequestID}" class="btn btn-sm btn-primary btn-icon">
                    <i class="fa-solid fa-eye" style="font-size:11px"></i>
                </a>`;

            var appStr = `
                <a href="#/approverequest?itemId=${valueToEva.WorkflowRequestID}" class="btn btn-sm btn-primary btn-icon">
                    <i class="fa-solid fa-pen" style="font-size:11px"></i>
                </a>`;

            var editStr = `
                <a href="#/newrequest?itemId=${valueToEva.WorkflowRequestID}" class="btn btn-sm btn-primary btn-icon">
                    <i class="fa-solid fa-pen" style="font-size:11px"></i>
                </a>`;

            if (valueToEva.Approval_Status === "Pending" && valueToEva.ReturnForCorrection === "No") {
                return appStr;
            } else if (valueToEva.Approval_Status === "Pending" && valueToEva.ReturnForCorrection === "Yes"){
                return editStr;
            } else {
                return viewStr; 
            }
               
        }
    };

  $("#dashboard-tabs").empty();

  // if (MainApplication.isUserAnActor) {

  $("#dashboard-tabs").append(`
    <div class="dashboard-tabs">
        <button id="pendingTab" class="tab-btn" data-tab="pending">
            Action Required (<span id="auditsAwaitingMyAction"></span>)
        </button>

        <button id="myAuditsTab" class="tab-btn active" data-tab="myAudits">
            My Entries
        </button>
    </div>
`);

  $(".tab-btn").on("click", function () {

    $(".tab-btn").removeClass("active");
    $(this).addClass("active");

    const tab = $(this).data("tab");

    switch (tab) {

        case "myAudits":
            MainApplication.DashboardComponent.currentTab = "MyAudits";
            MainApplication.DashboardComponent.showTableData(AppRequest.myItems);
            break;

        case "pending":
            MainApplication.DashboardComponent.currentTab = "Pending";
            MainApplication.DashboardComponent.showTableData(AppRequest.pendingItems);
            break;
    }

});

  // Fetch data for both tabs

  MainApplication.DashboardComponent.pendingRequests();

  MainApplication.DashboardComponent.myRequests();

  MainApplication.DashboardComponent.currentTab = "MyAudits";

  setTimeout(function () {
    globalDefinitions.closeLoader();
  }, 2000);
};

MainApplication.DashboardComponent.pendingRequests = function () {
  var queryCaml = [
    {
      ascending: "FALSE",
      orderby: "Modified",
    },
    {
      operator: "Eq",
      field: "Approval_Status",
      type: "Text",
      val: "Pending",
    },

    // {

    //     operator: 'Eq',

    //     field: 'PendingUserLogin',

    //     type: 'Text',

    //     val: CurrentUserProperties.email

    // },
  ];

  if (
    MainApplication.configuredTaskMembers[
      globalDefinitions.stageDefinitions.lineManager
    ].belongs
  ) {
    queryCaml.push({
      evaluator: "Or",
      operator: "Eq",
      field: "Current_Approver",
      type: "Text",
      val: globalDefinitions.stageDefinitions.lineManager,
    });
  }

  if (globalDefinitions.stageDefinitions.employee) {

    queryCaml.push({

        evaluator: "Or",

        operator: 'Eq',

        field: 'PendingUserLogin',

        type: 'Text',

        val: CurrentUserProperties.email

    });

  }


  if (globalDefinitions.stageDefinitions.hod) {
    queryCaml.push({
      evaluator: "Or",
      operator: "Eq",
      field: "PendingUserLogin",
      type: "Text",
      val: CurrentUserProperties.email,
    });
  }

  queryCaml = customWorkflowEngine.setupTaskForGroups(queryCaml);

  var query = viContext.camlBuilder(queryCaml);

  var extraProperties = {
    merge: true,

    data: [
      "ID",
      "Title",
      "WorkflowRequestID",
      "Current_Approver",
      "Current_Approver_Code",
      "Approval_Status",

      "RequestCreated",
      "InitiatorEmailAddress",
      "InitiatorLogin",
      "Transaction_History",
      "ReturnForCorrection",

      "Modified",
      "PendingUserEmail",
      "PendingUserLogin",
      "Date",
      "DriverName",
      "Mileage",
      "Vehicle",
      "Registration",
      "Comment",
      "Status",
      "WeekNumber",
      "ProcessStatus",
      "Month",
      "Year",
      "WorkflowRequestID",
      "ApproverComment"
    ],
  };

  viContext.getListToItems(
    configProperties.VILIST.setting,
    query,
    extraProperties,
    true,
    null,
    function (tableData) {
      AppRequest.pendingItems = tableData;

      $("#auditsAwaitingMyAction").text(tableData.length);

      if (MainApplication.DashboardComponent.currentTab === "Pending") {
        MainApplication.DashboardComponent.showTableData(tableData);
      }
    },
  );
};

MainApplication.DashboardComponent.myRequests = function () {
  var queryToUse = [
    {
      ascending: "FALSE",

      orderby: "Modified",

      viewScope: "RecursiveAll",
    },
    {
      operator: "Eq",

      field: "InitiatorEmailAddress",

      type: "Text",

      val: CurrentUserProperties.email,
    },
  ];

  var query = viContext.camlBuilder(queryToUse);

  var extraProperties = {
    merge: true,

    data: [
      "ID",
      "Title",
      "WorkflowRequestID",
      "Current_Approver",
      "Current_Approver_Code",
      "Approval_Status",

      "RequestCreated",
      "InitiatorEmailAddress",
      "InitiatorLogin",
      "Transaction_History",
      "ReturnForCorrection",

      "Modified",
      "PendingUserEmail",
      "PendingUserLogin",
      "Date",
      "DriverName",
      "Mileage",
      "Vehicle",
      "Registration",
      "Comment",
      "Status",
      "WeekNumber",
      "ProcessStatus",
      "Month",
      "Year",
      "WorkflowRequestID",
      "ApproverComment"

    ],
  };

  viContext.getListToItems(
    configProperties.VILIST.setting,
    query,
    extraProperties,
    true,
    null,
    function (tableData) {
      var completedItems = tableData.filter(function (item) {
        return item.Approval_Status === "Completed";
      });

      var pendingItems = tableData.filter(function (item) {
        return item.Approval_Status === "Pending";
      });

      AppRequest.myItems = tableData;

      // AppRequest.ncData = MainApplication.AuditList;

      $(".dashboard-stats-grid").empty();

      $(".dashboard-stats-grid").append(
        `

          <div class="stat-card accent">
            <div class="stat-label">Total Violations</div>
            <div class="stat-value">${tableData.length}</div>

          </div>
          <div class="stat-card accent">
            <div class="stat-label">Pending Violations</div>
            <div class="stat-value">${pendingItems.length}</div>

          </div>
          <div class="stat-card accent">
            <div class="stat-label">Closed Violations</div>
            <div class="stat-value">${completedItems.length}</div>

          </div>

            `,
      );

      if (MainApplication.DashboardComponent.currentTab === "MyAudits") {
        MainApplication.DashboardComponent.showTableData(tableData);
      }
    },
  );
};

MainApplication.DashboardComponent.showTableData = function (tableData) {
  if (tableData.length === 0) {
    $("#tasktable").hide();

    $("#speed-data-table").empty();

    $(".threport").hide();

    $(".norequest").show();
  } else {
    $("#tasktable").show();

    $(".threport").show();

    $(".norequest").hide();

    viContext.manualTable(tableData);
  }
  
  $("#dashboard-page").addClass("active");
  globalDefinitions.closeLoader();

};
