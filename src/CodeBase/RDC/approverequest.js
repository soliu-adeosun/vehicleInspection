loadApproveRequestComponent = function () {
	if (MainApplication.cachedState.mode) {
		whenApproveRequestDependeciesLoaded();
	} else {
		MainApplication.cachedState.pageStateCall = loadApproveRequestComponent;
	}
};

var AppRequest;
var customWorkflowEngine;

MainApplication.ApproveRequestComponent.ApplicationDetails = function () {
	this.url = window.location.href;
	this.itemId = null;
	this.requestDetails = {};
	this.Attachments = [];
	this.FileUrls = {};
	this.FolderUrl = "";
	this.AttachmentLoader = {};
	this.messageTemplate = {};
	this.feedback = false;
	this.approverComment = "";
	this.transactionHistory = [];
	this.defaultStage = "AA1";
	this.returned = false;
	this.messageType = "standard";
	this.documentsToUpdate = {};
	this.mode = null;
	this.retrievedtableData = {};
};

whenApproveRequestDependeciesLoaded = function () {
	globalDefinitions.callLoader();
	// globalDefinitions.extendStages();
	$spcontext.assignAttributes();

	$spcontext.filesDictionary = {};

	AppRequest = new MainApplication.ApproveRequestComponent.ApplicationDetails();
	globalDefinitions.extendStages();
	customWorkflowEngine = new WorkflowManagerEngine(CurrentUserProperties);
	globalDefinitions.SetWorkflowRouting(customWorkflowEngine);
	AppRequest.itemId = $spcontext.getParameterByName("itemid", window.location.href);
	AppRequest.mode = $spcontext.getParameterByName("mode", window.location.href);

	$spcontext.filesDictionary = {};

	$spcontext.validationProperties.text.extend["ApproverComment"] = function (field) {
		var passed = false;
		if ((field.trim() !== "" && (AppRequest.actionTaken === globalDefinitions.stageDefinitions.decline || AppRequest.actionTaken === globalDefinitions.stageDefinitions.correction || AppRequest.actionTaken === "Revise")) || AppRequest.actionTaken === globalDefinitions.stageDefinitions.approve)
			passed = true;
		return passed;
	};
	
	$spcontext.applyValidationEvents();
	MainApplication.ApproveRequestComponent.recoverListData();
	// setTimeout(function () {
	// 	globalDefinitions.closeLoader();
	// }, 2000);
};

MainApplication.ApproveRequestComponent.recoverListData = function () {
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
			{
			    operator: 'Eq',
			    field: 'Approval_Status',
			    type: 'Text',
			    val: globalDefinitions.stageDefinitions.pending
			}
		]);

		var extraProperties = [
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
        ];

		viContext.getListToControl(globalDefinitions.stageDefinitions.listname, query, extraProperties, function (listProperties) {
			if ($.isEmptyObject(listProperties)) {
				MainApplication.notyf.error("Request is not pending approval...");
				$spcontext.redirect("#/", false);
				globalDefinitions.closeLoader();
			} else {
				customWorkflowEngine.routeEngine(customWorkflowEngine).updateRoutesinFlow(listProperties, function (resolved) {
					customWorkflowEngine.routeEngine(customWorkflowEngine).PageSecurity(customWorkflowEngine.stages.securityModeTask, listProperties.Current_Approver, listProperties.Approval_Status, function (error) {
						// if (MainApplication.configuredTaskMembers[listProperties.Current_Approver].belongs) {

							if (typeof error === "undefined") {
								listProperties.Date = $spcontext.stringnifyDate({
								value: listProperties.Date,
								includeTime: false,
								format: "dd/mm/yy",
								});

								listProperties.Transaction_History =
									$spcontext.JSONToObject(
									listProperties.Transaction_History,
								);

								listProperties.Mileage = listProperties.Mileage + " " + configProperties.MILEAGEUNIT.setting;

								listProperties.Status = $spcontext.JSONToObject(listProperties.Status);

								AppRequest.retrievedtableData = listProperties.Status;

								if (listProperties.Transaction_History.length !== 0) {
									$("#transaction-history").show();
									globalDefinitions.displayHistory(listProperties.Transaction_History);
								}

								MainApplication.buildInspectionTable("view-table", "view");
								AppRequest.requestDetails = listProperties;

								$spcontext.htmlBind(listProperties);
								globalDefinitions.closeLoader();
							} else {
								globalDefinitions.HandlerError("You are not allowed to access this request");
								globalDefinitions.AuditLogManager_SaveLog({
									Action: `Unauthorized action on Vehicle Inspection ${listProperties.WorkflowRequestID}`,
									Message: "User is not allowed to act on this request",
								});
								setTimeout(function () {
									globalDefinitions.closeLoader();
								}, 1000);
								$spcontext.redirect("#/", false);
							}

						// }
					}); //commented here
				}); //commented here
			}
		});
	} else {
		globalDefinitions.closeLoader();
		MainApplication.notyf.error("Invalid Request...");
		$spcontext.redirect("#/", false);
	}
};

MainApplication.ApproveRequestComponent.confirmSubmit = function (actionTaken) {
	$("#confirmModal").modal("show");
	AppRequest.actionTaken = actionTaken;
	MainApplication.confirmAction = MainApplication.ApproveRequestComponent.actionConfirmed;
};

MainApplication.ApproveRequestComponent.actionConfirmed = function () {
	$("#confirmModal").modal("hide");
	MainApplication.ApproveRequestComponent.saveDataToList(AppRequest.actionTaken);
};

MainApplication.ApproveRequestComponent.saveDataToList = function (actionTaken) {
	globalDefinitions.onActionClicked();

	var tempData = $spcontext.bind({});

	if ($spcontext.checkPassedValidation()) {
		// if (CurrentUserProperties.title === AppRequest.requestDetails.EmployeeName) {
			// var formData = $spcontext.bind({});
		// } else {
			var formData = {};
		// }
		

		AppRequest.comment = $("#approvercomment").val();
		formData.ApproverComment = AppRequest.comment;


		// Build custom message for history action
		let historyActionMessage = "";

		if (actionTaken === "Approved") {
			historyActionMessage = "Line Manager approved";
		} else if (actionTaken === "Declined") {
			historyActionMessage = "Line Manager declined";
		}

		var historyProp = {
			stage: AppRequest.requestDetails.Current_Approver,
			comment: AppRequest.comment,
			action: historyActionMessage,
		};

		formData = customWorkflowEngine.routeEngine(customWorkflowEngine).requestHistoryHandler(formData, AppRequest.requestDetails.Transaction_History, historyProp);
		if (actionTaken === "Approved") {
			formData = customWorkflowEngine.routeEngine(customWorkflowEngine).runRouting(formData, AppRequest.requestDetails.Current_Approver_Code, actionTaken);
		} else {
			formData.Current_Approver = "Author";
			formData.Current_Approver_Code = AppRequest.defaultStage;
			formData.PendingUserLogin = AppRequest.requestDetails.InitiatorEmailAddress;
			formData.PendingUserEmail = AppRequest.requestDetails.InitiatorEmailAddress;
			formData.Approval_Status = "Pending";
			formData.ReturnForCorrection = "Yes";
		}

		globalDefinitions.onActionCompleted();
		MainApplication.ApproveRequestComponent.proceedToList(formData);
	} else {
		globalDefinitions.HandlerError("", true);
		globalDefinitions.onActionFailed();
	}
};

MainApplication.ApproveRequestComponent.proceedToList = function (formData) {
	globalDefinitions.callLoader();

	formData.ID = AppRequest.requestDetails.ID;

	viContext.updateItems([formData], globalDefinitions.stageDefinitions.listname, function () {
		// AppRequest.requestDetails.Current_Approver = formData.Current_Approver;
		globalDefinitions.closeLoader();
		globalDefinitions.HandlerSuccess(`You have successfully taken action on this request`);
		globalDefinitions.AuditLogManager_SaveLog({
			Action: `took action on RDC request ${AppRequest.requestDetails.WorkflowRequestID}`,
		});
		$spcontext.redirect("#/", false);
	});		
	globalDefinitions.closeLoader();
};
