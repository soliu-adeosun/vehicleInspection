import * as React from "react";
// import { NewLoader } from "../../../../Global/NewLoader";
// import ClientButton from "../../../../Global/ClientButton";

require("dashboard");

export default class Dashboard extends React.Component<{}, {}> {
  public render(): React.ReactElement {
    return (
      <>
      {/* <NewLoader /> */}
      <section
        className="view"
        id="dashboard-page"
        aria-labelledby="staff-title"
      >
        <div className="section-header" style={{ marginBottom: 14 }}>
          {/* <h2 className="section-title" id="staff-title">
            Violation Notice Dashboard
          </h2> */}
        </div>
        <div className="dashboard-stats-grid" />
        {/* <p className="record-info" id="staff-count" aria-live="polite">
          Record count: <span id="staff-count-value">0</span>
        </p> */}
        <div id='dashboard-tabs' />
        <div className="table-wrap">
          <div className="norequest hidden text-center py-6 text-gray-500 text-sm sm:text-base">
              No entries...
          </div>
          <table aria-label="Speed data" className="hidden" id="tasktable">
            <thead>
              <tr>
                <th>S/N</th>
                <th speed-table-data="DriverName" scope="col">
                  Driver Name
                </th>
                <th speed-table-data="Date" scope="col">
                  Date 
                </th>
                <th speed-table-data="WeekNumber" scope="col">
                  Week Number 
                </th>
                <th speed-table-data="Vehicle" scope="col">
                  Vehicle 
                </th>
                <th speed-table-data="LicensePlate" scope="col">
                  License Plate 
                </th>
                <th speed-table-data="Mileage" scope="col">
                  Mileage 
                </th>
                {/* <th speed-table-data="ProcessStatus" scope="col">
                  Status 
                </th> */}
                <th speed-table-data="Title" scope="col">
                  Action 
                </th>
              </tr>
            </thead>
            <tbody id="speed-data-table" />
          </table>
        </div>
        <div>
          <ul id="myrequestpagination" className="pagination"></ul>
        </div>
      </section>
      </>
    );
  }

  public componentDidMount(): void {
    window.loadDashboardComponent();
  }
}
