// Webapp

const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ"; //< used for sorting
const url = "https://amsys-3.vercel.app/api";

console.log("PALITI KOG KAPE BAI! ;D");

const QRBox = document.getElementById("qrBox");
const pinInput = document.getElementById("pinInput");
const pinKeypad = document.getElementById("pinKeypad");
const facultyName = document.getElementById("user-name");
const emailButton = document.getElementById("emailSend");
const recordsList = document.getElementById("recordsList");
const scheduleList = document.getElementById("scheduleList");
const pinLoginForm = document.getElementById("pinLoginForm");
const logoutButton = document.getElementById("logoutButton");
const sectionSelect = document.getElementById("sectionSelect");
const subjectSelect = document.getElementById("subjectSelect");
const attendanceDate = document.getElementById("attendanceDate");
const sectionSelected = document.getElementById("sectionSelected");
const attendanceRecordsCount = document.getElementById("attendanceRecords");
const studentAttendanceDate = document.getElementById("studentAttendanceDate");

var localNewDate = new Date();
var localDate = new Date(localNewDate.getTime() - localNewDate.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
var automaticLogoutTimer = null;
var facultyEmail = null;

studentAttendanceDate.value = localDate;

// Methods --------------------------------------------------------------------------------------------------------------------

function updateDateAndTime()
{
	attendanceDate.innerText = new Date().toDateString();
}

function clearThings()
{
	// if ( clearQR ) QRBox.innerText = "";
	recordsList.innerText = "";
	attendanceRecordsCount.innerText = 0;
	document.getElementById("recordsListHeader").innerText = "";
}

function resetTimer()
{
	if ( automaticLogoutTimer != null ) clearTimeout(automaticLogoutTimer);
	automaticLogoutTimer = setTimeout(() => {
		clearThings();
		logoutButton.click();
	}, 1 * 60 * 1000);
}

async function loadAttendanceList()
{
	if ( sectionSelect.value == "" || subjectSelect.value == "" ) {
		clearThings();
		return;
	}
	
	// load enrolled students
	
	const enrolledStudentsResult = await fetch(`${ url }/${ sectionSelect.value }/zNames`);
	if ( !enrolledStudentsResult.ok ) { clearThings(true); return; }
	const enrolledStudentsData = ( await enrolledStudentsResult.text() ).split(',');
	if ( enrolledStudentsData.length === 0 ) return;
	
	// load student attendance
	
	let studentAttendanceResult = await fetch(`${ url }/zAttendance/${ studentAttendanceDate.value }/${ sectionSelect.value }/${ subjectSelect.value }`);
	if ( !studentAttendanceResult.ok ) { //< load attendance history if it couldn't find one.
		studentAttendanceResult = await fetch(`${ url }/zAttendanceHistory/${ studentAttendanceDate.value }/${ sectionSelect.value }/${ subjectSelect.value }`);
		if ( !studentAttendanceResult.ok ) { //< if again couldn't find one, then return
			clearThings();
			recordsList.innerHTML = `<tr><td style="width: 100%; text-align: center; font-size: 18px;">No attendance list yet</td></tr>`;
			return;
		}
	}
	const studentAttendanceData = ( await studentAttendanceResult.text() ).split(',');
	if ( studentAttendanceData.length === 0 ) return;

	// display student attendance history

	document.getElementById("recordsListHeader").innerHTML = `
		<tr>
			<th>Student</th>
			<th>School ID</th>
			<th>Section</th>
			<th>Subject</th>
			<th>Time</th>
			<th>Status</th>
		</tr>
	`;

	let lastRecordList = '', attendanceCount = 0;

	Array.from(letters).forEach(letter => {
		enrolledStudentsData.forEach((student, studentIndex) => {
			const enrolledStudentData = student.split('-');
			if ( enrolledStudentData[0][0] != letter ) return;
			lastRecordList += `
				<tr>
					<td>${ enrolledStudentData[0] }</td>
					<td>${ enrolledStudentData[1] }</td>
					<td>${ sectionSelect.value }</td>
					<td>${ subjectSelect.value }</td>
					<td id="r${ studentIndex }-1">-- --</td>
					<td id="r${ studentIndex }-2" class="absent">&#10005;</td>
				</tr>
			`;
		});
	});

	recordsList.innerHTML = lastRecordList;

	// check every students attendance puts check mark if present

	let studentAttendanceArray = [], absentCount = 0;

	Array.from(letters).forEach(letter => {
		studentAttendanceData.forEach(studentAttendance => {
			const attendanceData = studentAttendance.split('-');
			if ( attendanceData[0][0] != letter || studentAttendanceArray.includes(studentAttendance) ) return;
			studentAttendanceArray.push(studentAttendance);
		});
	});

	Array.from(letters).forEach(letter => {
		enrolledStudentsData.forEach((student, studentIndex) => {
			const enrolledStudentData = student.split('-');
			if ( enrolledStudentData[0][0] != letter ) return;
			studentAttendanceArray.forEach(studentAttendance => {
				const attendanceData = studentAttendance.split('-');
				if ( enrolledStudentData[0] != attendanceData[0] ) return;
				const cellTime = document.getElementById(`r${ studentIndex }-1`);
				const cellStatus = document.getElementById(`r${ studentIndex }-2`);
				if ( !cellTime || !cellStatus ) return;
				cellTime.innerText = `${ attendanceData[2]?.split('|')[1] ?? "--" } ${ attendanceData[2]?.split('|')[2] ?? "--" }`;
				if ( attendanceData[2] !== undefined ) {
					cellStatus.innerHTML = "&#10004;";
					cellStatus.classList.remove("absent");
					cellStatus.classList.add("present");
				} else {
					absentCount++;
				}
			});
		});
	});

	attendanceRecords.innerText = `${ studentAttendanceArray.length - absentCount }/${ enrolledStudentsData.length }`;
}

async function loadSections()
{	
	sectionSelected.innerText = ( sectionSelect.value == "" ) ? "N/A" : sectionSelect.value;
	
	if ( sectionSelect.value == "" ) {
		scheduleList.innerText = "Your class schedule will appear here.";
		return;
	}
	
	const schedulesResult = await fetch(`${ url }/${ sectionSelect.value }`);
	if ( !schedulesResult.ok ) return;
	const schedulesData = await schedulesResult.json();
	if ( Object.keys(schedulesData).length === 0 ) return;

	let schedules = "";
	const days = [ "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday" ];

	Object.entries(schedulesData).forEach(([key, value]) => {
		if ( key == "zNames" ) return;
		const schedule = value.split(" | ");
		let scheduleTime = "";
		schedule.forEach((sched, index) => {
			if ( index == schedule.length - 1 ) return;
			const scheduleData = sched.split(',');
			let stopSearchingTheDay = false;
			days.forEach((day, index) => {
				if ( stopSearchingTheDay ) return;
				if ( scheduleData[0] == day[0] || ( index == 3 && scheduleData[0] == `${ days[3][0] }${ days[3][1] }` ) ) {
					scheduleTime += day;
					stopSearchingTheDay = true;
				}
			});
			const room = ( scheduleData[6] == "NULL" ) ? null : `Room ${ scheduleData[6] }`;
			scheduleTime += ` ${ scheduleData[1] } ${ scheduleData[2] } ${ scheduleData[3] } ${ scheduleData[4] } ${ scheduleData[5] } ${ room?.replaceAll('_','-') } <br/>`;
		});
		schedules += `
			<div class="schedule-item">
				<div><strong>${ key.toUpperCase() }</strong><small>${ schedule[schedule.length-1] }</small></div>
				<div class="schedule-time">${ scheduleTime }</div>
			</div>
		`;
	});
	
	scheduleList.innerHTML = schedules;
}

// Events --------------------------------------------------------------------------------------------------------------------

sectionSelect.addEventListener("change", async () =>
{
	scheduleList.innerText = "Your class schedule will appear here.";
});

subjectSelect.addEventListener("change", async () =>
{
});

pinLoginForm.addEventListener("submit", async (e) =>
{
	localNewDate = new Date();
	localDate = new Date(localNewDate.getTime() - localNewDate.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
	studentAttendanceDate.value = localDate;
	e.preventDefault();
	const pin = document.getElementById("pinInput").value;
	const errorMessage = document.getElementById("loginError");
	errorMessage.hidden = true;
	try {
		const response = await fetch(`${url}/login`, {
			method: "POST",
			headers: { "Content-Type": "text/plain" },
			body: pin
		});
		if ( !response.ok ) throw new Error("Invalid PIN. Please try again.");
		const data = await response.json();
		document.getElementById("loginScreen").hidden = true;
		document.getElementById("dashboard").hidden = false;
		facultyName.innerText = data.teacher?.replaceAll('_',' ');
		facultyEmail = data.email;
	} catch (error) {
		errorMessage.textContent = error.message || "Login failed. Please try again.";
		errorMessage.hidden = false;
	}
});

logoutButton.addEventListener("click", () =>
{
	facultyEmail = null;
	sectionSelect.value = "";
	subjectSelect.value = "";
	recordsList.innerText = "";
	scheduleList.innerText = "";
	document.getElementById("loginScreen").hidden = false;
	document.getElementById("dashboard").hidden = true;
	document.getElementById("pinInput").value = '';
	document.getElementById("user-name").innerText = '';
});

pinInput.addEventListener("focus", () => 
{
    pinKeypad.hidden = false;
});

pinKeypad.addEventListener("click", (event) => 
{
    const button = event.target.closest("button[data-key]");
    if (!button) return
    const key = button.dataset.key;
    const maxLength = Number(pinInput.maxLength);
    if (key === "clear") pinInput.value = "";
    else if (key === "backspace") pinInput.value = pinInput.value.slice(0, -1);
    else if (!maxLength || pinInput.value.length < maxLength) pinInput.value += key;
    pinInput.dispatchEvent(new Event("input", { bubbles: true }));
});

emailButton.addEventListener("click", async () => 
{
	if ( sectionSelect.value == "" || subjectSelect.value == "" ) {
		alert("You need to select your class section & subject");
		return;
	}

	const emailResponse = await fetch(`${ url }/email/send`);
	if ( !emailResponse.ok ) return;
	const emailData = await emailResponse.json();
	
	await fetch("https://api.emailjs.com/api/v1.0/email/send", {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({
			service_id: emailData.sid,
			template_id: emailData.tid,
			user_id: emailData.uid,
			template_params: {
				email: facultyEmail,
				fromEmail: "rentechnologies@charchar-company.com",
				emailTitle: `Attendance of ${ studentAttendanceDate.value }`,
				companyName1: "Attendance Monitoring",
				companyName2: "Attendance Monitoring",
				companyName3: "Attendance Monitoring",
				subject: "Here's the electronically generated attendance report.",
				body: `<a href="https://amsys.wasmer.app/?sec=${ sectionSelect.value }&sub=${ subjectSelect.value }&dt=${ studentAttendanceDate.value }">Click this link</a>`
			}
		})
	});

	alert("The attendance report has been sent to your email.");
});

[ "pointerdown", "touchstart", "keydown" ].forEach((event) => 
{
	document.addEventListener(event, resetTimer, { passive: true });
});

// Schedulers -----------------------------------------------------------------------------------------------------------------

setInterval(async () =>
{
	loadSections();
	loadAttendanceList();
	
	if ( sectionSelect.value == "" || subjectSelect.value == "" ) {
		QRBox.innerText = "";
		return;
	}
	
	let encodedURL = encodeURIComponent(`https://amsys.wasmer.app/?sec=${ sectionSelect.value }&sub=${ subjectSelect.value }&date=${ studentAttendanceDate.value }&faculty=${ facultyName.textContent }`);

	const qrGeneratorResponse = await fetch(`https://api.tinyqrc.com/v1/qr?data=${ encodedURL }`);
	if ( !qrGeneratorResponse.ok ) return;
	const qrGeneratorData = await qrGeneratorResponse.text();
	if ( qrGeneratorData.length === 0 ) return;
	
	QRBox.innerHTML = qrGeneratorData;
}, 2 * 1000);

setInterval(async () => 
{
	// load attendance list

	let studentAttendanceResult = await fetch(`${ url }/zAttendance`);
	if ( !studentAttendanceResult.ok ) return;
	const studentAttendanceData = await studentAttendanceResult.json();
	if ( Object.keys(studentAttendanceData).length === 0 ) return;

	// save the last 10 attendance to the history

	if ( Object.keys(studentAttendanceData).length > 10 ) {
		Object.entries(studentAttendanceData).forEach(async ([key1, value1], index1) => {
			if ( index1 > 9 ) return;
			Object.entries(value1).forEach(([key2, value2], index2) => {
				Object.entries(value2).forEach(async ([key3, value3], index3) => {
					await fetch(`${ url }/zAttendanceHistory/${ key1 }/${ key2 }/${ key3 }`, {
						method: "PUT",
						headers: { "Content-Type": "text/plain" },
						body: value3
					});
				});
			});
			await fetch(`${ url }/zAttendance/${ key1 }`, { method: "DELETE" });
		});
	}
}, 1 * 3600 * 1000);

setInterval(updateDateAndTime, 5 * 60 * 1000);

// Callbacks --------------------------------------------------------------------------------------------------------------

updateDateAndTime();
resetTimer();

