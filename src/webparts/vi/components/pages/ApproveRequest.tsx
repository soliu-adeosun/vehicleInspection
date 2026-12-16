import * as React from "react";
import { Link } from "react-router-dom";
import ClientButton from "../../../../Global/ClientButton";

require("approverequest");

export default class ApproveRequest extends React.Component<{}, {}> {
  public render(): React.ReactElement {
    return (
          <div className="form-card">
            <h1 className="form-card-title">Vehicle Inspection Checklist</h1>
    
            <div className="form-card">
              <div id="create-menu-form">
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label" htmlFor="cm-seats">
                      Vehicle
                    </label>
                    <input
                      className="form-input"
                      type="text"
                      id="cm-seats"
                      speed-bind="Vehicle"
                      speed-bind-class="MetaData"
                      readOnly
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="cm-date">
                     Date
                    </label>
                    <input
                      className="form-input"
                      type="text"
                      id="cm-date"
                      speed-bind="Date"
                      speed-bind-class="MetaData"
                      readOnly
                    />
                  </div>
                  
                </div>
    
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label" htmlFor="">
                      Mileage
                    </label>
                    <input
                      className="form-input"
                      type="text"
                      speed-bind="Mileage"
                      speed-bind-class="MetaData"
                      readOnly
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="cm-seats">
                      Driver Name
                    </label>
                    <input
                      className="form-input"
                      type="text"
                      id="cm-seats"
                      speed-bind="DriverName"
                      speed-bind-class="MetaData"
                      readOnly
                    />
                  </div>
                  
                </div>
                
              </div>
    
              <div className="table-wrap" style={{ marginTop: "20px" }}>
              <table aria-label="Staff bookings" id="view-table">

              </table>
              
            </div>
            </div>
    
            <div id="food-inspection-form" style={{ marginTop: "20px" }}>
              <div className="form-group">
                <label className="form-label" htmlFor="fh-comments">
                  Comments / Recommendations
                </label>
                <textarea
                  className="form-input"
                  id="fh-comments"
                  rows={4}
                  placeholder="Add any comments or recommendations from the inspection..."
                  speed-bind="Comment"
                  readOnly
                />
              </div>
            </div>

            <div id="commentBox" style={{ marginTop: "20px" }}>
              <div className="form-group">
                <label className="form-label" htmlFor="fh-comments">
                  Comments (Line Manager)
                </label>
                <textarea
                  className="form-input"
                  rows={4}
                  id="approvercomment"
                  speed-bind-validate="ApproverComment"
                  speed-include-control="false"
                  speed-as-static="true"
                  speed-validate-type="ApproverComment"
                  speed-event-switch="false"
                  speed-validate-msg="Please tell us why you want to decline this report!"
                  placeholder="Enter text here..."
                  defaultValue={""}
                />
              </div>
            </div>

            <div className="form-actions" style={{ marginTop: "20px" }}>
                <ClientButton func="ApproveRequestComponent.confirmSubmit"
                  clax="btn btn-primary"
                  prop="Approved">
                  <i className="fa-solid fa-check" aria-hidden="true" />
                  Approve
                  </ClientButton>

					      <ClientButton func="ApproveRequestComponent.confirmSubmit" clax="btn btn-secondary" prop="Declined" attr="id='rtnBtn'">
                  Decline
                  </ClientButton>
                <Link
                  className="btn btn-ghost"
                  to="/"
                >
                  Back
                </Link>
              </div>

              <div className="row mt-3" style={{ marginTop: "20px" }}>
					<h3>Audit Trail</h3>
					<table className="w-full table-mobile">
						<thead className="border-b border-gray-200">
							<tr>
								<th className="px-3 sm:px-6 py-3 sm:py-4 text-left text-xs font-semibold text-blue-600 uppercase tracking-wider" scope="col">
									Name
								</th>
								<th className="px-3 sm:px-6 py-3 sm:py-4 text-left text-xs font-semibold text-blue-600 uppercase tracking-wider" scope="col">
									Stage
								</th>
								<th className="px-3 sm:px-6 py-3 sm:py-4 text-left text-xs font-semibold text-blue-600 uppercase tracking-wider" scope="col">
									Action
								</th>
								<th className="px-3 sm:px-6 py-3 sm:py-4 text-left text-xs font-semibold text-blue-600 uppercase tracking-wider" scope="col">
									Comment
								</th>
								<th className="px-3 sm:px-6 py-3 sm:py-4 text-left text-xs font-semibold text-blue-600 uppercase tracking-wider" scope="col">
									Action Time
								</th>
							</tr>
						</thead>
						<tbody id="logs"></tbody>
					</table>
				</div>


          </div>
        );
  }

  public componentDidMount(): void {
    window.loadApproveRequestComponent();
  }
}
