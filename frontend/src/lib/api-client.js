import { isTokenExpired, TOKEN_REFRESH_MARGIN_SECONDS, getLoginPath, markSessionExpired, markPasswordReset, markAccountDeactivated } from "./auth";

// TODO: replace with actual microservice endpoint
export const API_BASE = "http://localhost:8080";

async function request(path, options = {}) {
  const { method = "POST", body } = options;
  console.log(`[api-client] ${method} ${API_BASE}${path}`, body);
  // Stub: simulate network delay
  await new Promise((r) => setTimeout(r, 600));
  return { success: true, message: "mock response" };
}

async function actualRequest(path, options = {}) {
  //this is the actual requaet methed that used to call backend api
  const { method = "POST", body } = options;

  const response = await fetch(`${API_BASE}${path}`, {
    method,
    // lets the browser store the refresh cookie that staff logins set
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  if (!response.ok) {
    throw new Error(`HTTP Error ${response.status}`);
  }

  return await response.json();
}

// ── Session (refresh token) ───────────────────────────────────────────────────
// The refresh token is an HttpOnly cookie set by the backend, so JS never sees it. These calls
// only need credentials: "include" for the browser to send and store it.

let refreshInFlight = null;

// Swaps the refresh cookie for a new JWT. Callers in the same tab share one request,
// because every refresh rotates the cookie.
export function refreshSession(role) {
  if (!role) return Promise.resolve(false);
  if (!refreshInFlight) {
    refreshInFlight = requestNewToken(role).finally(() => {
      refreshInFlight = null;
    });
  }
  return refreshInFlight;
}

async function requestNewToken(role) {
  try {
    const response = await fetch(`${API_BASE}/api/auth/refresh`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role }),
    });
    if (!response.ok) return false;
    const result = await response.json();
    if (!result.isSuccess) {
      // an admin reset this account's password, so the login page can say why
      if (result.reason === "PASSWORD_RESET") markPasswordReset();
      else if (result.reason === "ACCOUNT_DEACTIVATED") markAccountDeactivated();
      return false;
    }
    sessionStorage.setItem("token", result.token);
    sessionStorage.setItem("role", result.role);
    return true;
  } catch (error) {
    return false;
  }
}

// Revokes the refresh cookie on the server (its row goes to status 0). Never throws.
export async function endServerSession(role) {
  try {
    await fetch(`${API_BASE}/api/auth/logout`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role }),
    });
  } catch {
    // still log out locally if the server can't be reached
  }
}

// Ends the session on the server as well, then clears this tab.
export async function logoutSession(role) {
  await endServerSession(role);
  sessionStorage.clear();
}

// Sends the JWT, renewing it first when it's about to expire, and once more if the backend
// rejects it anyway (an expired JWT, or one whose session was revoked, comes back as 403).
async function authorizedFetch(path, { headers = {}, ...init }) {
  const role = sessionStorage.getItem("role");
  if (isTokenExpired(TOKEN_REFRESH_MARGIN_SECONDS)) {
    await refreshSession(role);
  }

  let response = await sendWithToken(path, headers, init);
  if (response.status === 401 || response.status === 403) {
    if (await refreshSession(role)) {
      response = await sendWithToken(path, headers, init);
    } else {
      // The session was revoked on the server (status 0) or has run out, so nothing can renew it.
      endSessionInTab(role);
    }
  }
  return response;
}

function endSessionInTab(role) {
  const loginPath = getLoginPath(role);
  if (!loginPath) return;
  sessionStorage.removeItem("token");
  sessionStorage.removeItem("role");
  markSessionExpired();
  window.location.href = loginPath;
}

function sendWithToken(path, headers, init) {
  return fetch(`${API_BASE}${path}`, {
    ...init,
    // lets the browser store the refresh cookie the student device check sets
    credentials: "include",
    headers: { ...headers, Authorization: `Bearer ${sessionStorage.getItem("token")}` },
  });
}

//this is api endpoint calling  with method

export async function protectedRequestPath(path, options = {}) {
  const { method = "GET", body = null } = options;

  const response = await authorizedFetch(path, {
    method,
    headers: {
      "Content-Type": "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(errorText || `HTTP Error ${response.status}`);
  }

  return response.json();
}

//this is for protected apis
async function protectedRequest(path, options = {}) {
  const { method = "POST", body } = options;

  const response = await authorizedFetch(path, {
    method,
    headers: {
      "Content-Type": "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  if (!response.ok) {
    throw new Error(`HTTP Error ${response.status}`);
  }

  return await response.json();
}

//protected request with file handling for FormData
async function protectedRequestWithFileHandling(path, options = {}) {
  const { method = "POST", body } = options;

  const headers = {};

  // Only add Content-Type for JSON requests
  if (!(body instanceof FormData)) {
    headers["Content-Type"] = "application/json";
  }

  const response = await authorizedFetch(path, {
    method,
    headers,
    body:
      body instanceof FormData
        ? body
        : body
        ? JSON.stringify(body)
        : undefined,
  });

  if (!response.ok) {
    throw new Error(`HTTP Error ${response.status}`);
  }

  return await response.json();
}

export async function studentLogin(identifier, password) {
  return actualRequest("/api/auth/student-login", {
    body: { identifier, password },
  });
}

export async function studentRegister(data) {
  // return request("/auth/student/register", { body: data });
  return actualRequest("/api/test/hello", { body: data });
}

export async function sendOtp(identifier) {
  // TODO: POST /auth/otp/send  body: { identifier }
  // Returns: { success: true, expires_in: 45 }
  return { success: true, expires_in: 45 };
}

export async function verifyOtp(otp, identifier) {
  const response = await fetch('/api/test/otp/verify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ 
      otp: parseInt(otp), 
      identifier: parseInt(identifier) 
    }),
  });
  if (!response.ok) throw new Error(`HTTP Error ${response.status}`);
  return await response.json();
}

export async function resendOtp(phone) {
  return request("/auth/otp/resend", { body: { phone } });
}

export async function instructorLogin(email, password) {
  return actualRequest("/api/auth/instructor-login", {
    body: { email, password },
  });
}

export async function instructorRegister(data) {
  console.log("Registering instructor with data:", data);
  return actualRequest("/api/test/instructor/register", { body: data });
}

// poll whether the current session's account is still active
export async function getSessionStatus() {
  return protectedRequestPath('/api/session/status', { method: 'GET' });
}

// right after a student logs in: registers this browser on first login, otherwise checks it's the registered one
export async function verifyStudentDevice(deviceId) {
  return protectedRequestPath('/api/device/verify', {
    method: 'POST',
    body: { deviceId },
  });
}

// ── Admin ─────────────────────────────────────────────────────────────────────

// TODO: replace with actual microservice endpoint
export async function adminLogin(username, password) {
  return actualRequest("/api/auth/admin-login", {
    body: { username, password },
  });
}

// ── Cashier ───────────────────────────────────────────────────────────────────

// TODO: replace with actual microservice endpoint
export async function cashierLogin(username, password) {
  return actualRequest("/api/auth/cashier-login", {
    body: { username, password },
  });
}

// ── Teacher ───────────────────────────────────────────────────────────────────

// TODO: replace with actual microservice endpoint
export async function teacherLogin(username, password) {
  return actualRequest("/api/auth/tutor-login", {
    body: { username, password },
  });
}

// ── Teacher Classes ───────────────────────────────────────────────────────────

// TODO: replace with actual microservice endpoint
export async function getClasses() {
  return protectedRequest("/api/class/get-all-classes", { method: "GET" });
}

// submit grades for a submission, as the class's tutor
export async function submitTutorGrades(payload) {
  return protectedRequest("/api/class/submissions/grade", {
    method: "POST",
    body: payload,
  });
}

// edit marks/comments for a submission that's already been graded, as the class's tutor
export async function editTutorSubmissionGrade(payload) {
  return protectedRequest("/api/class/submissions/edit-grade", {
    method: "PUT",
    body: payload,
  });
}

// get pending regrade requests for the tutor's own classes
export async function getPendingRegradeRequests() {
  return protectedRequestPath("/api/class/regrade-requests", { method: "GET" });
}

// get a single regrade request's detail (previous marks, reason, etc), as the class's tutor
export async function getRegradeRequestById(regradeRequestSeq) {
  return protectedRequestPath(`/api/class/regrade-requests/${regradeRequestSeq}`, { method: "GET" });
}

// TODO: replace with actual microservice endpoint
export async function createClass(data) {
  console.log("Creating class with data:", data);
  return protectedRequest("/api/class/create", { body: data });
}

export async function updateClass(id, data) {
  return protectedRequest(`/api/class/update/${id}`, {
    method: "PUT",
    body: {
      display_name: data.display_name,
      description: data.description,
      subject_name: data.subject_name,
      monthly_fee: data.monthly_fee,
    },
  });
}

// TODO: replace with actual microservice endpoint
export async function deleteClass(id) {
  return request(`/teacher/classes/${id}`, { method: "DELETE", body: { id } });
}

// ── Teacher Papers ────────────────────────────────────────────────────────────

// TODO: replace with actual microservice endpoint
export async function getClassPapers(classId) {
  return request(`/teacher/classes/${classId}/papers`, { method: "GET" });
}

// TODO: replace with actual microservice endpoint
export async function uploadPaper(classId, paperData) {
  console.log("Uploading paper for classId:", classId, "with data:", paperData);
  if (!classId) {
    classId = 1; // Default classId for testing
  }
  return protectedRequestWithFileHandling(`/api/class/${classId}/uploadpaper`, {
    body: paperData,
  });
}

// edits an existing paper's details, as the class's tutor (only allowed while it has no submissions)
export async function updatePaper(paperId, paperData) {
  return protectedRequestWithFileHandling(`/api/class/edit-paper/${paperId}`, {
    method: "PUT",
    body: paperData,
  });
}


//this is the actual ,ethod to used for send data to backend
export async function uploadAnswerSheet(classId, paperId, answerSheet) {
  const formData = new FormData();

  formData.append("classId", classId);
  formData.append("paperId", paperId);
  formData.append("answerSheet", answerSheet);

  return protectedRequestWithFileHandling(
    "/api/student/answer-sheet/upload",
    {
      body: formData,
    }
  );
}

// Study packs, student: sends the bank transfer slip for a pack. `formData` holds `slip` and `reference`.
// Returns { isSuccess, message, pack }.
export async function submitStudyPackBankTransfer(id, formData) {
  return protectedRequestWithFileHandling(`/api/student/study-packs/${id}/bank-transfer`, {
    method: "POST",
    body: formData,
  });
}

// soft-deletes a paper, as the class's tutor
export async function deleteUploadPaper(paperId) {
  return protectedRequestPath(`/api/class/delete-paper/${paperId}`, {
    method: "DELETE",
  });
}

// toggles a paper between PUBLISHED and DRAFT, as the class's tutor
export async function toggleClassPaperPublish(paperId) {
  return protectedRequestPath(`/api/class/toggle-paper-publish/${paperId}`, {
    method: "PUT",
  });
}

// ── Teacher Instructors ───────────────────────────────────────────────────────

// TODO: replace with actual microservice endpoint
export async function getInstructors() {
  return protectedRequest("/api/instructor/get-all-instructors", { method: "GET" });
}

//get engaged instructors for a specific tutor
export async function getEngagedInstructors() {
  return protectedRequestPath("/api/tutor/get-engaged-instructors", { method: "GET" });
}

export async function createInstructor(data) {
  return protectedRequest("/api/instructor/create", { body: data });
}

// TODO: replace with actual microservice endpoint
export async function updateInstructor(id, data) {
  return request(`/teacher/instructors/${id}`, { method: "PUT", body: data });
}

// TODO: replace with actual microservice endpoint
export async function deleteInstructor(id) {
  return request(`/teacher/instructors/${id}`, {
    method: "DELETE",
    body: { id },
  });
}

// ── Students ──────────────────────────────────────────────────────────────────

// TODO: replace with actual microservice endpoint
export async function getStudents() {
  return protectedRequest("/api/student/get-all-students", { method: "GET" });
}

//get single student by id for profile display
export async function getStudentById(id) {
  return protectedRequest(`/api/student/get-student/${id}`, { method: 'GET' });
}

//get enrolled classes fro students
export async function getEnrolledClass() {
  return protectedRequest("/api/student/get-all-enrolled-class", { method: "GET" });
}

//api method to handle api request for addClass
export async function addClasstostudent(data) {
  return protectedRequest("/api/student/add-class-student", { body: data });
}

export async function getStudentsTeachers() {
  return protectedRequestPath("/api/tutor/get-all-teachers", { method: "GET" });
}

export async function updateStudent(id, data) {
  return protectedRequestPath(`/api/student/update/${id}`, { method: "PUT", body: data });
}

// get per-question grade breakdown for a graded paper
export async function getGradeDetailsForPaper(paperId) {
  return protectedRequestPath(`/api/student/paper/${paperId}/grade-details`, { method: 'GET' });
}

// submit a regrade request for a graded paper, as the student
export async function createRegradeRequest(paperId, payload) {
  return protectedRequestPath(`/api/student/paper/${paperId}/regrade-request`, {
    method: 'POST',
    body: payload,
  });
}

// get the student's own (most recent) regrade request for a paper, if any
export async function getRegradeRequestForPaper(paperId) {
  return protectedRequestPath(`/api/student/paper/${paperId}/regrade-request`, { method: 'GET' });
}

// ── Admin Instructors ─────────────────────────────────────────────────────────

// TODO: replace with actual microservice endpoint
export async function getAdminInstructors() {
  return request("/admin/instructors", { method: "GET" });
}

export async function adminUpdateInstructor(id, data) {
  return protectedRequestPath(`/api/instructor/admin/update/${id}`, {
    method: "PUT",
    body: data,
  });
}

export async function activateInstructor(id) {
  return protectedRequestPath(`/api/instructor/admin/activate/${id}`, {
    method: "PUT",
  });
}

export async function deactivateInstructor(id) {
  return protectedRequestPath(`/api/instructor/admin/deactivate/${id}`, {
    method: "PUT",
  });
}

// ── Student Profile ───────────────────────────────────────────────────────────

// TODO: replace with actual microservice endpoint
export async function getEnrolledClasses() {
  return request("/student/classes", { method: "GET" });
}

// TODO: replace with actual microservice endpoint
export async function getStudentProfile() {
  return request("/student/profile", { method: "GET" });
}

// TODO: replace with actual microservice endpoint
export async function updateStudentProfile(data) {
  return request("/student/profile", { method: "PUT", body: data });
}

// remove/unenroll student from a class
export async function removeClassFromStudent(classId) {
  return protectedRequest("/api/student/remove-class-student", {
    body: { classSeq: classId },
  });
}

// ── Payments ──────────────────────────────────────────────────────────────────

// TODO: replace with actual microservice endpoint
export async function getPayments() {
  return request("/cashier/payments", { method: "GET" });
}

// TODO: replace with actual microservice endpoint
export async function approvePayment(id, referenceNumber) {
  return protectedRequest(`/api/payments/${id}/approve`, {
    body: { reference_number: referenceNumber },
  });
}

// TODO: replace with actual microservice endpoint
export async function rejectPayment(id, rejectionReason) {
  return protectedRequest(`/api/payments/${id}/reject`, {
    body: { rejection_reason: rejectionReason },
  });
}

// create bank account
export async function createBankAccount(data) {
  return protectedRequest("/api/payments/bank-account/create", { body: data });
}

// update bank account
export async function updateBankAccount(id, data) {
  return protectedRequestPath(`/api/payments/bank-account/update/${id}`, { method: "PUT", body: data });
}

// delete bank account
export async function deleteBankAccount(id) {
  return protectedRequestPath(`/api/payments/bank-account/delete/${id}`, { method: "DELETE" });
}

// TODO: replace with actual microservice endpoint
export async function createStudent(data) {
  return request("/cashier/students", { body: data });
}

// ── Tutors ────────────────────────────────────────────────────────────────────

// get single tutor by ID for profile display
export async function getTutorById(id) {
  return protectedRequest(`/api/tutor/get-tutor/${id}`, { method: "GET" });
}

export async function getTutors() {
  return protectedRequest("/api/tutor/get-all-tutors", { method: "GET" });
}

export async function createTutor(data) {
  return protectedRequest("/api/tutor/create", { body: data });
}

export async function updateTutor(id, data) {
  return protectedRequestPath(`/api/tutor/update/${id}`, {
    method: "PUT",
    body: data,
  });
}

export async function deleteTutor(id) {
  return protectedRequestPath(`/api/tutor/delete/${id}`, {
    method: "DELETE",
    body: { id },
  });
}

// admin edits a tutor's profile fields directly, no current-password confirmation required
export async function adminUpdateTutor(id, data) {
  return protectedRequestPath(`/api/tutor/admin/update/${id}`, {
    method: "PUT",
    body: data,
  });
}

// admin resets a tutor's password directly, no current password required
export async function adminResetTutorPassword(id, data) {
  return protectedRequestPath(`/api/tutor/admin/reset-password/${id}`, {
    method: "PUT",
    body: data,
  });
}

// admin resets an instructor's password directly, no current password required
export async function adminResetInstructorPassword(id, data) {
  return protectedRequestPath(`/api/instructor/admin/reset-password/${id}`, {
    method: "PUT",
    body: data,
  });
}

// admin resets a cashier's password directly, no current password required
export async function adminResetCashierPassword(id, data) {
  return protectedRequestPath(`/api/cashier/admin/reset-password/${id}`, {
    method: "PUT",
    body: data,
  });
}

// admin activates a tutor account
export async function activateTutor(id) {
  return protectedRequestPath(`/api/tutor/admin/activate/${id}`, {
    method: "PUT",
  });
}

// admin deactivates a tutor account
export async function deactivateTutor(id) {
  return protectedRequestPath(`/api/tutor/admin/deactivate/${id}`, {
    method: "PUT",
  });
}

// toggle a class's active/inactive status
export async function toggleClassStatus(classId) {
  return protectedRequestPath(`/api/class/toggle-status/${classId}`, { method: 'PUT' });
}

// ── Cashiers ──────────────────────────────────────────────────────────────────

// TODO: replace with actual microservice endpoint
export async function getCashiers() {
  return protectedRequestPath("/api/cashier/get-all-cashiers", {
    method: "GET",
  });
}

// TODO: replace with actual microservice endpoint
export async function createCashier(data) {
  return protectedRequest("/api/cashier/create", { body: data });
}

// TODO: replace with actual microservice endpoint
export async function updateCashier(id, data) {
  return protectedRequestPath(`/api/cashier/update/${id}`, {
    method: "PUT",
    body: data,
  });
}

// TODO: replace with actual microservice endpoint
export async function deleteCashier(id) {
  return protectedRequestPath(`/api/cashier/delete/${id}`, {
    method: "DELETE",
    body: { id },
  });
}

export async function getTeacherPapers(teacherId) {
  // TODO: GET /instructor/teachers/:teacherId/papers
  return [];
}

export async function getPaperSubmissions(paperId) {
  // TODO: GET /instructor/papers/:paperId/submissions
  return [];
}

export async function getTeacherPaperSubmissions(classId, paperId) {
  // TODO: GET /teacher/classes/:classId/papers/:paperId/submissions
  return [];
}

export async function teacherGradeSubmission(submissionId, gradeData) {
  // TODO: POST /teacher/submissions/:submissionId/grade
  return {};
}

export async function getSubmissionForGrading(submissionId) {
  // TODO: GET /teacher/submissions/:submissionId
  return {};
}

// export async function submitGrades(submissionId, gradesData) {
//   // TODO: POST /teacher/submissions/:submissionId/grades
//   // body: { awarded_marks: [{ question_id, marks_awarded, comment }] }
//   return {};
// }

// get bank accounts
export async function getBankAccounts() {
  return protectedRequest("/api/payments/get-all-bankAcoounts", {
    method: "GET",
  });
}

//make banktransfer payment
export async function makeBankTransfer(formData) {
  return protectedRequestWithFileHandling("/api/payments/makeBakTransfer", {
    method: "POST",
    body: formData,
  });
}

// TODO: replace with actual microservice endpoint
export async function getPaymentRecords() {
  return protectedRequestPath("/api/payments/get-all-payments", {
    method: "GET",
  });
}

// admin edits a cashier's profile fields directly, no current-password confirmation required
export async function adminUpdateCashier(id, data) {
  return protectedRequestPath(`/api/cashier/admin/update/${id}`, {
    method: "PUT",
    body: data,
  });
}

// admin activates a cashier account
export async function activateCashier(id) {
  return protectedRequestPath(`/api/cashier/admin/activate/${id}`, {
    method: "PUT",
  });
}

// admin deactivates a cashier account
export async function deactivateCashier(id) {
  return protectedRequestPath(`/api/cashier/admin/deactivate/${id}`, {
    method: "PUT",
  });
}

// ── Admin dashboard ──────────────────────────────────────────────────────────────

// Returns { active, newThisMonth }
export async function getAdminStudentSummary() {
  return protectedRequest("/api/admin-dashboard/student-summary", {
    method: "GET",
  });
}

// Returns { pending, oldestWaitingMinutes }
export async function getAdminSlipsToVerify() {
  return protectedRequest("/api/admin-dashboard/slips-to-verify", {
    method: "GET",
  });
}

// Returns { total, slips: [{ id, studentName, studentNo, className, tutorName, month, year, amount, waitingMinutes }] }
// Slips are oldest first; `limit` caps how many are returned (server max 20).
export async function getAdminSlipQueue(limit = 5) {
  return protectedRequest(`/api/admin-dashboard/slip-queue?limit=${limit}`, {
    method: "GET",
  });
}

// Returns { total, streams: [{ stream, count }] } — active students only, largest stream first
export async function getAdminStudentsByStream() {
  return protectedRequest("/api/admin-dashboard/students-by-stream", {
    method: "GET",
  });
}

// Returns [{ id, name, photoUrl, description, subject, level, mediums, phone, classCount, studentCount }]
// Active tutors only; shown in the admin Classes directory.
export async function getAdminClassTutors() {
  return protectedRequest("/api/admin-class/tutors", { method: "GET" });
}

// Returns [{ id, tutorId, title, batchYear, level, type, medium, paymentFormat, price, monthlyFee, description, enrolledCount }]
export async function getAdminTutorClasses(tutorId) {
  return protectedRequest(`/api/admin-class/tutors/${tutorId}/classes`, { method: "GET" });
}

// Returns the class with its tutor and enrollments ({ total, paidThisMonth, free }); an empty body when not found.
export async function getAdminClassDetail(classId) {
  return protectedRequest(`/api/admin-class/classes/${classId}`, { method: "GET" });
}

// Sessions of a class. A session is { id, name, access, mode, startsAt, expiresAt, hall, recordingCode, shares, resourceCount }.
export async function getAdminClassSessions(classId) {
  return protectedRequestPath(`/api/admin-class/classes/${classId}/sessions`, { method: "GET" });
}

// The three below return { isSuccess, message, session }.
export async function createAdminClassSession(classId, data) {
  return protectedRequestPath(`/api/admin-class/classes/${classId}/sessions`, { method: "POST", body: data });
}

export async function updateAdminClassSession(classId, sessionId, data) {
  return protectedRequestPath(`/api/admin-class/classes/${classId}/sessions/${sessionId}`, { method: "PUT", body: data });
}

export async function deleteAdminClassSession(classId, sessionId) {
  return protectedRequestPath(`/api/admin-class/classes/${classId}/sessions/${sessionId}`, { method: "DELETE" });
}

// Resources of a session. A resource is { id, type, title, kind, fileName, size, url }; a file's url is
// an address on the backend ("/uploads/session_resources/...").
export async function getAdminSessionResources(classId, sessionId) {
  return protectedRequestPath(`/api/admin-class/classes/${classId}/sessions/${sessionId}/resources`, { method: "GET" });
}

// formData: type, title, kind and either file or url. Returns { isSuccess, message, resource }.
export async function addAdminSessionResource(classId, sessionId, formData) {
  return protectedRequestWithFileHandling(`/api/admin-class/classes/${classId}/sessions/${sessionId}/resources`, {
    body: formData,
  });
}

export async function deleteAdminSessionResource(classId, sessionId, resourceId) {
  return protectedRequestPath(`/api/admin-class/classes/${classId}/sessions/${sessionId}/resources/${resourceId}`, {
    method: "DELETE",
  });
}

// ── Instructors ──────────────────────────────────────────────────────────────────

//get single instrctor by ID for profile display
export async function getInstructorById(id) {
  return protectedRequest(`/api/instructor/get-instructor/${id}`, { method: 'GET' });
}


export async function getInstructorTeachers() {
  return protectedRequestPath("/api/instructor/get-instructor-teachers", {
    method: "GET",
  });
 }

//this make api call to backend for submit grades
export async function submitGrades(payload) {
  return protectedRequest("/api/instructor/submissions/grade", {
    method: "POST",
    body: payload,
  });
}

// edit marks/comments for a submission that's already been graded, as an instructor
export async function editInstructorSubmissionGrade(payload) {
  return protectedRequest("/api/instructor/submissions/edit-grade", {
    method: "PUT",
    body: payload,
  });
}

// get pending regrade requests across every tutor the instructor is engaged with
export async function getInstructorPendingRegradeRequests() {
  return protectedRequestPath("/api/instructor/regrade-requests", { method: "GET" });
}

// get a single regrade request's detail (previous marks, reason, etc), as an instructor
export async function getInstructorRegradeRequestById(regradeRequestSeq) {
  return protectedRequestPath(`/api/instructor/regrade-requests/${regradeRequestSeq}`, { method: "GET" });
}


// ── Study Packs ───────────────────────────────────────────────────────────────

// Creates a study pack together with its sessions, as an admin. `formData` is multipart:
// the form fields, an `items` JSON array of sessions, and an optional `cover` image.
export async function createStudyPack(formData) {
  return protectedRequestWithFileHandling("/api/study-pack/create", {
    body: formData,
  });
}

// Saves a study pack as the signed-in teacher. It is always a draft: the teacher comes from the token, the revenue
// split is the institute's standard one, and only the teacher's own recordings and classes are accepted.
// Same multipart form as createStudyPack. Returns { isSuccess, message }.
export async function createMyStudyPack(formData) {
  return protectedRequestWithFileHandling("/api/study-pack/create-mine", {
    body: formData,
  });
}

// ── Admin: student registration ─────────────────────────────────────────────────

// Returns { isSuccess, message, duplicate, name, studentId } — name and studentId describe the
// existing student when the contact number is already registered. `contactNumber` is "0771234567".
export async function checkStudentDuplicate(contactNumber) {
  return protectedRequest(
    `/api/admin/student/check-duplicate?contactNumber=${encodeURIComponent(contactNumber)}`,
    { method: "GET" }
  );
}

// Registers a student as an admin. `formData` is multipart: the registration fields, the
// password, and an optional `photo` image. Returns { isSuccess, message, studentId, studentSeq }.
export async function registerStudentAsAdmin(formData) {
  return protectedRequestWithFileHandling("/api/admin/student/register", {
    body: formData,
  });
}

// Returns { count } — students registered since midnight (Sri Lanka time)
export async function getAdminStudentsRegisteredToday() {
  return protectedRequest("/api/admin/student/registered-today", {
    method: "GET",
  });
}

// ── Admin: my account ───────────────────────────────────────────────────────────

// Returns { isSuccess, fullName, username, email, phone, role, photoUrl } for the signed-in admin.
export async function getAdminAccount() {
  return protectedRequest("/api/admin/account/me", { method: "GET" });
}

// Saves the signed-in admin's details. 
export async function updateAdminAccount(formData) {
  return protectedRequestWithFileHandling("/api/admin/account/update", {
    body: formData,
  });
}

// Every study pack with its sessions. A teacher's token gets only their own packs.
export async function getStudyPacks() {
  return protectedRequestPath("/api/study-pack/list", { method: "GET" });
}

// Changes a study pack as an admin. Same multipart form as createStudyPack; the sessions are replaced.
// Returns { isSuccess, message, pack }.
export async function updateStudyPack(id, formData) {
  return protectedRequestWithFileHandling(`/api/study-pack/update/${id}`, {
    method: "PUT",
    body: formData,
  });
}

// Changes one of the signed-in teacher's own study packs. Its status and revenue split stay as they are.
export async function updateMyStudyPack(id, formData) {
  return protectedRequestWithFileHandling(`/api/study-pack/update-mine/${id}`, {
    method: "PUT",
    body: formData,
  });
}

// The active classes of a teacher, for the study pack form's Class dropdown. Returns [{ id, name, subject }].
// A teacher's token always gets their own classes, whatever id is sent.
export async function getStudyPackClasses(tutorId) {
  return protectedRequestPath(
    `/api/study-pack/classes?tutorId=${encodeURIComponent(tutorId)}`,
    { method: "GET" }
  );
}

// Saves the signed-in teacher's profile. `formData` is multipart: firstName, lastName, email, bio, mediums (comma
// separated), removePhoto, an optional `photo` image, and currentPassword + newPassword to change the password.
// Returns { isSuccess, message, field } where `field` names the input the server refused.
export async function updateTeacherProfile(formData) {
  return protectedRequestWithFileHandling("/api/teacher-account/update", {
    body: formData,
  });
}

// Changes the signed-in admin's password. Returns { isSuccess, message, field } — `field` is
// "currentPassword" when the current password was wrong.
export async function changeAdminPassword({ currentPassword, newPassword }) {
  return protectedRequest("/api/admin/account/change-password", {
    body: { currentPassword, newPassword },
  });
}
