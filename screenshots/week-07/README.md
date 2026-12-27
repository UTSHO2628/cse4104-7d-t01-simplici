# Week 07 Screenshots

Screenshots of the running React frontend connected to the real backend (Node.js and Express) and PostgreSQL 16. They were taken automatically by the end-to-end test in `testing/e2e/` with Chrome. All data is dummy data.

## Desktop (1440 px)

| File | Shows |
|---|---|
| `01_home.png` | Landing page with live server status |
| `02_login_error.png`, `02b_login_validation.png` | Login with the wrong password message and empty-field validation |
| `03_register.png`, `03b_register_validation.png` | Registration with password strength, and validation errors |
| `04_dashboard.png`, `04b_dashboard_empty.png` | Dashboard with data from the API, and the empty state of a new user |
| `05_new_document.png`, `05b_new_document_validation.png` | New Document form (upload, document type, language, level) and its validation |
| `06_document_pdf_split_view.png` | Uploaded PDF shown in the split view |
| `07_document_image.png` | Uploaded image (medical report) |
| `08_document_text_split_view.png` | Pasted text, paragraph by paragraph |
| `09_history.png`, `09b_history_delete_confirm.png`, `09c_history_no_match.png` | History with filters, delete confirmation, no-match state |
| `10_chat.png` | Chat with document page (question service connected in Week 08) |
| `11_profile.png`, `11b_profile_delete_dialog.png` | Profile and settings, wrong-password message, delete-account dialog |
| `12_forbidden.png` | A normal user opening an admin page (403) |
| `13_dashboard_bangla.png`, `13b_history_bangla.png` | Bangla interface |
| `14_admin_dashboard.png` | Admin dashboard with totals and the activity chart |
| `15_admin_users.png`, `15b_admin_deactivate_confirm.png` | Admin user management and the deactivate confirmation |
| `16_not_found.png` | 404 page |
| `17_api_integration_summary.png`, `17b_api_network_log.png` | API calls recorded in the browser during the test |
| `18_automated_tests.png` | Unit test and end-to-end test results |
| `19_frontend_folder_structure.png` | Frontend folder structure |

## Mobile (390 px) and tablet (820 px)

| File | Shows |
|---|---|
| `m01_home.png` to `m08_user_menu.png` | Landing, login, dashboard, new document, document view, history, profile and the account menu on a phone |
| `t01_admin_dashboard.png` to `t04_history.png` | Admin dashboard, users, dashboard and history on a tablet (icon sidebar) |
