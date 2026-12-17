loadNewRequestComponent = function () {
  if (MainApplication.cachedState.mode) {
    whenNewRequestDependeciesLoaded();
  } else {
    setTimeout(function () {
      MainApplication.cachedState.pageStateCall = loadNewRequestComponent;
    }, 1000);
  }
};

var AppRequest;
var customWorkflowEngine;

MainApplication.NewRequestComponent.ApplicationDetails = function () {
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
  this.hodName = "";
  this.hodEmail = "";
  this.ncData = [];
  this.revisionDate = "";
  this.DocumentID = "";
  this.tableRecord = {};
  this.retrievedtableData = {};
  this.action = "";
};

function whenNewRequestDependeciesLoaded() {
  $spcontext.assignAttributes();
  MainApplication.CurrentPageSubmitFunction =
    MainApplication.NewRequestComponent.confirmSubmit;
  AppRequest = new MainApplication.NewRequestComponent.ApplicationDetails();
  globalDefinitions.extendStages();

  AppRequest.itemId =
    $spcontext.getParameterByName("itemid", window.location.href) ||
    $spcontext.getParameterByName("itemId", window.location.href);
  $("#vehicle-select").html(
    '<option value="">Select a vehicle</option>' + MainApplication.vehicles.map(v => `<option value="${v.Title}" data-registration="${v.Registeration}" data-licenseplate="${v.LicensePlate}">${v.Title} - ${v.LicensePlate}</option>`
  ).join(""));

  $("#driver-select").html(
    '<option value="">Select a driver</option>' +
      (MainApplication.drivers || [])
        .map((d) => `<option value="${d.Title}">${d.Title}</option>`)
        .join("")
  );

  AppRequest.mode = $spcontext.getParameterByName("mode", window.location.href);

  $("#cm-date").on("change", MainApplication.NewRequestComponent.runVehicleWeekCheck);
  $("#vehicle-select").on("change", MainApplication.NewRequestComponent.runVehicleWeekCheck);

  customWorkflowEngine = new WorkflowManagerEngine(CurrentUserProperties);
  globalDefinitions.SetWorkflowRouting(customWorkflowEngine);
  customWorkflowEngine
    .routeEngine(customWorkflowEngine)
    .setCurrentUserAsInitiator();
  if (AppRequest.itemId !== null && AppRequest.itemId !== "") {
    MainApplication.NewRequestComponent.recoverListData();
  } else {
    MainApplication.NewRequestComponent.generateTable();
  }

  globalDefinitions.closeLoader();
}

MainApplication.NewRequestComponent.recoverListData = function () {
  if (AppRequest.itemId !== null && AppRequest.itemId !== "") {
    var query = viContext.camlBuilder([
      {
        rowlimit: 1,
      },

      {
        operator: "Eq",
        field: "WorkflowRequestID",
        type: "Text",
        val: AppRequest.itemId,
      },
    ]);

    var extraProperties = [
      "ID",
      "Title",
      "Date",
      "DriverName",
      "Mileage",
      "Vehicle",
      "Registration",
      "LicensePlate",
      "Comment",
      "Status",
      "WeekNumber",
      "ProcessStatus",
      "Month",
      "Year",
      "ReturnForCorrection",
      "Transaction_History",
      "InitiatorEmailAddress",
      "InitiatorName",
      "Current_Approver",
      "Current_Approver_Code",
      "Approval_Status",
      "WorkflowRequestID",
      "PendingUserLogin",
      "PendingUserEmail",
    ];

    viContext.getListToControl(
      globalDefinitions.stageDefinitions.listname,
      query,
      extraProperties,
      function (listProperties) {
        if ($.isEmptyObject(listProperties)) {
          MainApplication.notyf.error("Request does not exist...");
          $spcontext.redirect("#/", false);
          globalDefinitions.closeLoader();
        } else {
          // Only allow edit when returned for correction (decline) or still a draft save
          var canEdit =
            listProperties.ReturnForCorrection === "Yes" ||
            listProperties.ProcessStatus === "Save";

          if (!canEdit) {
            globalDefinitions.HandlerError(
              "This request cannot be edited. Open it from View instead.",
            );
            globalDefinitions.closeLoader();
            $spcontext.redirect(
              "#/viewrequest?itemid=" + encodeURIComponent(AppRequest.itemId),
              false,
            );
            return;
          }

          // Normalize date for <input type="date">
          if (listProperties.Date) {
            listProperties.Date = $spcontext.stringnifyDate({
              value: listProperties.Date,
              includeTime: false,
              format: "yy-mm-dd",
            });
          }

          listProperties.Transaction_History =
            $spcontext.JSONToObject(
            listProperties.Transaction_History,
          );

          listProperties.Status = $spcontext.JSONToObject(
            listProperties.Status,
          );

          AppRequest.retrievedtableData = listProperties.Status;
          AppRequest.requestDetails = listProperties;

          // Build editable checklist rows into the existing <tbody id="data-table">
          // (do NOT use buildInspectionTable here — that injects a full table)
          MainApplication.NewRequestComponent.generateTableFromData(
            AppRequest.retrievedtableData,
          );

          $spcontext.htmlBind(listProperties);

          // Ensure selects reflect recovered values (htmlBind may not always hit them)
          if (listProperties.Vehicle) {
            $("#vehicle-select").val(listProperties.Vehicle);
          }
          if (listProperties.DriverName) {
            $("#driver-select").val(listProperties.DriverName);
          }

          globalDefinitions.closeLoader();
        }
      },
    );
  } else {
    globalDefinitions.closeLoader();
    MainApplication.notyf.error("Invalid Request...");
    $spcontext.redirect("#/", false);
  }
};

// Form submission processes
MainApplication.NewRequestComponent.confirmSubmit = function (action) {
  AppRequest.action = action;
  MainApplication.confirmAction =
    MainApplication.NewRequestComponent.actionConfirmed;
  $("#confirmModal").modal("show");
};

MainApplication.NewRequestComponent.actionConfirmed = function () {
  MainApplication.NewRequestComponent.saveDataToList();
};

MainApplication.NewRequestComponent.saveDataToList = function () {
  globalDefinitions.onActionClicked();

  var formData = $spcontext.bind({});

  if ($spcontext.checkPassedValidation()) {
    AppRequest.tableRecord = MainApplication.NewRequestComponent.collectData();
    formData.RequestCreated = $spcontext.serverDate();

    formData.Status = AppRequest.tableRecord;
    formData.Status = JSON.stringify(formData.Status);

    const selectedVehicle = document.getElementById("vehicle-select");

    const selectedOption = selectedVehicle.options[selectedVehicle.selectedIndex];

    const registration = selectedOption.dataset.registration;
    const licensePlate = selectedOption.dataset.licenseplate;
    const vehicleTitle = selectedOption.value;

    formData.Registration = registration;
    formData.LicensePlate = licensePlate;
    formData.Vehicle = vehicleTitle;

    formData.Title = `${vehicleTitle} - ${licensePlate}`;


    const inspectionDate = new Date($("#cm-date").val());

    formData.WeekNumber = MainApplication.NewRequestComponent.getWeekNumber(inspectionDate);
    formData.WeekNumber = Number(formData.WeekNumber);
    formData.Year = $spcontext.serverDate().getFullYear();
    formData.Month = $spcontext.serverDate().getMonth();
    formData.InitiatorName = CurrentUserProperties.title;
    formData.InitiatorEmailAddress = CurrentUserProperties.login;
    formData.HOD = SP.FieldUserValue.fromUser(MainApplication.staffDetails[formData.InitiatorEmailAddress].HodEmail);
    if (AppRequest.action === "save") {
      formData.ProcessStatus = "Save";
    } else if (AppRequest.action === "submit") {
      formData.ProcessStatus = "Submit";
    }

    globalDefinitions.callLoader();
    AppRequest.returned =
      (AppRequest.requestDetails &&
        AppRequest.requestDetails.ReturnForCorrection) ||
      "No";

    if (AppRequest.returned === "Yes") {
      // Resubmit after line-manager decline
      formData.ReturnForCorrection = "No";
      formData.ProcessStatus = "Submit";

      var historyProp = {
        stage: AppRequest.requestDetails.Current_Approver,
        comment: "",
        action: "Report Resubmitted",
      };
      formData = customWorkflowEngine.routeEngine(customWorkflowEngine).requestHistoryHandler(formData, AppRequest.requestDetails.Transaction_History, historyProp);
      formData = customWorkflowEngine
        .routeEngine(customWorkflowEngine)
        .runRouting(formData);
    } else {
      formData = customWorkflowEngine
        .routeEngine(customWorkflowEngine)
        .requestHistoryHandler(formData, AppRequest.transactionHistory, {
          stage: "Author",
          comment: "",
          action: "Report Created",
        });
      formData = customWorkflowEngine
        .routeEngine(customWorkflowEngine)
        .runRouting(formData);
    }

    MainApplication.NewRequestComponent.proceedToList(formData);
  } else {
    globalDefinitions.HandlerError("", true);
    globalDefinitions.onActionFailed();
  }
};

MainApplication.NewRequestComponent.proceedToList = function (formData) {
  if (AppRequest.itemId == null) {
    viContext.createItems(
      [formData],
      globalDefinitions.stageDefinitions.listname,
      function (createdItemsProperties) {
        var itemID = createdItemsProperties[0].get_id();
        var updateObj = {};
        updateObj.ID = itemID;
        updateObj.WorkflowRequestID =
          globalDefinitions.stageDefinitions.workflowcode + itemID;

        AppRequest.requestDetails = formData;
        AppRequest.requestDetails.WorkflowRequestID =
          updateObj.WorkflowRequestID;
        // updateObj.Title = updateObj.WorkflowRequestID;

        updateObj.Year = $spcontext.serverDate().getFullYear();

        viContext.updateItems(
          [updateObj],
          globalDefinitions.stageDefinitions.listname,
          function () {
            globalDefinitions.HandlerSuccess(`Survey submitted successfully`);
            //   MainApplication.NewRequestComponent.resetFoodInspectionForm();
            // $spcontext.redirect("#/", false);
			$spcontext.resetBind();
            globalDefinitions.closeLoader();

            globalDefinitions.AuditLogManager_SaveLog({
              Action: `Submitted Vehicle Inspection Form ${AppRequest.requestDetails.WorkflowRequestID}`,
            });
            // });

            globalDefinitions.onActionCompleted();
			
			whenNewRequestDependeciesLoaded();
          },
        );
      },
    );
  } else {
    formData.ID = AppRequest.requestDetails.ID;

    viContext.updateItems(
      [formData],
      globalDefinitions.stageDefinitions.listname,
      function () {
        var msg =
          AppRequest.returned === "Yes"
            ? "Request updated and resubmitted successfully"
            : "Request updated successfully";
        globalDefinitions.HandlerSuccess(msg);
        $spcontext.resetBind();
        globalDefinitions.closeLoader();

        globalDefinitions.AuditLogManager_SaveLog({
          Action:
            (AppRequest.returned === "Yes"
              ? "Resubmitted"
              : "Updated") +
            " Vehicle Inspection Form " +
            AppRequest.requestDetails.WorkflowRequestID,
        });

        globalDefinitions.onActionCompleted();

        // After a correction resubmit, send the user back to the dashboard
        if (AppRequest.returned === "Yes") {
          $spcontext.redirect("#/", false);
        } else {
          whenNewRequestDependeciesLoaded();
        }
      },
    );
  }
};

MainApplication.NewRequestComponent.getWeekNumber = function (date) {
  // Clone the date so we don't modify the original
  const d = new Date(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()),
  );

  // Set to nearest Thursday
  d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7));

  // Get first day of the year
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));

  // Calculate full weeks
  return Math.ceil(((d - yearStart) / 86400000 + 1) / 7);
};

MainApplication.NewRequestComponent.generateTable = function () {
  const inspectionItems = MainApplication.inspectionItems;

  const tbody = document.getElementById("data-table");
  tbody.innerHTML = "";

  inspectionItems.forEach((item, index) => {
    const row = document.createElement("tr");

    row.innerHTML = `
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
          >
          <span>Bad</span>
        </label>
      </td>
    `;

    tbody.appendChild(row);
  });
};

MainApplication.NewRequestComponent.generateTableFromData = function (savedData) {
  const inspectionItems = MainApplication.inspectionItems || [];
  const tbody = document.getElementById("data-table");

  if (!tbody) {
    console.error('Container with id "data-table" not found');
    return;
  }

  tbody.innerHTML = "";

  // Map of inspection item -> status from previously saved Status JSON
  const statusMap = {};
  if (Array.isArray(savedData)) {
    savedData.forEach(function (entry) {
      if (!entry || typeof entry !== "object") return;
      var key = Object.keys(entry)[0];
      if (key) {
        statusMap[key] = String(entry[key] || "").trim();
      }
    });
  }

  // Prefer current checklist; keep any saved items that were later removed from the list
  const items = inspectionItems.slice();
  Object.keys(statusMap).forEach(function (key) {
    if (items.indexOf(key) === -1) {
      items.push(key);
    }
  });

  if (items.length === 0) {
    // Fallback: empty checklist → still allow generateTable path
    MainApplication.NewRequestComponent.generateTable();
    return;
  }

  items.forEach(function (item, index) {
    var status = (statusMap[item] || "").toLowerCase();
    var row = document.createElement("tr");

    row.innerHTML =
      "<td>" +
      (index + 1) +
      "</td>" +
      '<td class="inspection-item">' +
      item +
      "</td>" +
      '<td class="status-cell">' +
      '<label class="status-option good">' +
      '<input type="radio" name="status-' +
      index +
      '" value="Good" class="status-radio" data-item="' +
      item +
      '"' +
      (status === "good" ? " checked" : "") +
      ">" +
      "<span>Good</span>" +
      "</label>" +
      '<label class="status-option bad">' +
      '<input type="radio" name="status-' +
      index +
      '" value="Bad" class="status-radio" data-item="' +
      item +
      '"' +
      (status === "bad" ? " checked" : "") +
      ">" +
      "<span>Bad</span>" +
      "</label>" +
      "</td>";

    tbody.appendChild(row);
  });
};

MainApplication.NewRequestComponent.collectData = function () {
  const radios = document.querySelectorAll(".status-radio");

  const result = [];

  radios.forEach((radio) => {
    if (radio.checked) {
      const item = radio.getAttribute("data-item");
      const status = radio.value;

      const entry = {};
      entry[item] = status;

      result.push(entry);
    }
  });

  console.log(result);

  return result;
};

MainApplication.NewRequestComponent.checkIfVehicleWeekExists = function (callback) {
  const selectedVehicle = document.getElementById("vehicle-select");
  const vehicleValue = selectedVehicle ? selectedVehicle.value : "";
  const inspectionDateVal = $("#cm-date").val();

  // Not enough data yet → treat as "does not exist"
  if (!vehicleValue || !inspectionDateVal) {
    if (typeof callback === "function") callback(false);
    return;
  }

  const inspectionDate = new Date(inspectionDateVal);
  const weekNumber = MainApplication.NewRequestComponent.getWeekNumber(inspectionDate);
  const year = inspectionDate.getFullYear();

  var query = [
    { rowlimit: 1 },
    {
      operator: "Eq",
      field: "Vehicle",
      type: "Text",
      val: vehicleValue
    },
    {
      operator: "Eq",
      field: "WeekNumber",
      type: "Number",
      val: weekNumber
    },
    {
      operator: "Eq",
      field: "Year",
      type: "Number",
      val: year
    }
  ];

  // When editing, exclude the current record
  if (AppRequest.itemId) {
    query.push({
      operator: "Neq",
      field: "WorkflowRequestID",
      type: "Text",
      val: AppRequest.itemId
    });
  }

  var caml = $spcontext.camlBuilder(query);

  viContext.getItem(
    globalDefinitions.stageDefinitions.listname,
    caml,
    function (_spMeta) {
      const exists = _spMeta.get_count() > 0;
      if (typeof callback === "function") callback(exists);
    },
    function () {
      // On error → allow the user to continue
      if (typeof callback === "function") callback(false);
    }
  );
};

MainApplication.NewRequestComponent.runVehicleWeekCheck = function() {
  MainApplication.NewRequestComponent.checkIfVehicleWeekExists(function (exists) {
    if (exists) {
      globalDefinitions.HandlerError(
        "This vehicle already has an inspection recorded for the selected week."
      );
      $("#cm-date").val("");
    }
  });
}