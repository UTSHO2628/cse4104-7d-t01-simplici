"""End-to-end test of the SimpliCI frontend against the real backend, with screenshots (Week 07).

Runs Chrome through Playwright. Every step checks what the user should see on the screen.
Needs a FRESH database with only the seed data (npm run migrate && npm run seed), because it
registers utsho@simplici.test. See testing/e2e/README.md.
"""
import json, os, re, sys, time
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

# Settings (environment variables override the defaults)
BASE = os.environ.get("FRONTEND_URL", "http://localhost:5173")
API = os.environ.get("API_URL", "http://localhost:5000/api/v1")
SHOTS = Path(os.environ.get("SHOTS_DIR", Path(__file__).parent / "output")); SHOTS.mkdir(parents=True, exist_ok=True)
SAMPLES = Path(__file__).resolve().parent.parent / "sample-documents"
CHROME = os.environ.get("CHROME_PATH")  # empty = the Chromium that Playwright installed
expect.set_options(timeout=15000)

results, console_errors, api_log = [], [], []

def step(name):
    def wrap(fn):
        try:
            fn(); results.append(("PASS", name)); print("PASS", name, flush=True)
        except Exception as e:
            results.append(("FAIL", name)); print("FAIL", name, "->", repr(e)[:400], flush=True)
    return wrap

def watch(page, label):
    page.on("console", lambda m: m.type == "error" and console_errors.append(f"[{label}] {m.text}"))
    page.on("pageerror", lambda e: console_errors.append(f"[{label}] pageerror {e}"))
    def on_resp(r):
        if r.url.startswith(API):
            api_log.append({"who": label, "method": r.request.method, "path": r.url[len(API):].split("?")[0], "query": r.url.split("?")[1] if "?" in r.url else "", "status": r.status, "t": time.strftime("%H:%M:%S")})
    page.on("response", on_resp)

def shot(page, name, full=False, keep_toasts=False):
    if not keep_toasts:
        for b in page.locator("div.fixed[aria-live] button").all():
            try: b.click(timeout=1000)
            except Exception: pass
    if full: page.evaluate("window.scrollTo(0, 0)")
    page.wait_for_timeout(400)
    page.screenshot(path=str(SHOTS / f"{name}.png"), full_page=full)

DEEP = """Deep Learning: Lecture Notes Week 3 (sample)

A convolutional neural network (CNN) applies learnable filters to an input image. Each filter slides over the image and produces a feature map that responds to a local pattern such as an edge or a texture.

Pooling layers reduce the spatial size of the feature maps. Max pooling keeps the largest value in each window, which makes the representation smaller and more robust to small shifts of the input.

Overfitting happens when a model memorises the training data instead of learning general patterns. Dropout, data augmentation and early stopping are common ways to reduce overfitting.

Transfer learning reuses a network that was trained on a large dataset such as ImageNet. Only the last layers are fine-tuned on the new, smaller dataset, which saves time and needs less data."""

CIRCULAR = """Admission Circular: Spring 2027 (sample)

Applications are invited for admission to the undergraduate programmes for the Spring 2027 semester. Online application opens on 1 December 2026 and closes on 31 December 2026.

Applicants must have passed SSC and HSC or equivalent examinations with a minimum GPA of 3.00 in each. The application fee is Tk 1,000 and is non-refundable.

The admission test will be held on 10 January 2027. Results will be published on the university website within seven days of the test."""

with sync_playwright() as p:
    browser = p.chromium.launch(**({"executable_path": CHROME} if CHROME else {}), args=["--no-sandbox"])
    ctx = browser.new_context(viewport={"width": 1440, "height": 900}, locale="en-GB", timezone_id="Asia/Dhaka")
    ctx.set_default_timeout(15000)
    page = ctx.new_page(); watch(page, "utsho")
    doc_ids = {}

    @step("Landing page loads and shows live server status")
    def _():
        page.goto(BASE + "/")
        expect(page.get_by_role("heading", level=1)).to_contain_text("Understand any complex document")
        expect(page.get_by_text("Server online")).to_be_visible()
        shot(page, "01_home", full=True)

    @step("Protected route redirects a visitor to Login")
    def _():
        page.goto(BASE + "/dashboard")
        page.wait_for_url("**/login")
        expect(page.get_by_role("heading", name="Log in")).to_be_visible()

    @step("Login validation and wrong password message")
    def _():
        page.get_by_role("button", name="Log in", exact=True).click()
        expect(page.get_by_text("Enter your email address.")).to_be_visible()
        expect(page.get_by_text("Enter your password.")).to_be_visible()
        shot(page, "02b_login_validation")
        page.get_by_label("Email").fill("rahim@simplici.test")
        page.get_by_label("Password", exact=True).fill("WrongPassword1")
        page.get_by_role("button", name="Log in", exact=True).click()
        expect(page.get_by_role("alert")).to_contain_text("Wrong email or password")
        shot(page, "02_login_error")

    @step("Registration validation (empty, invalid email, mismatch, consent)")
    def _():
        page.get_by_role("link", name="Register").click()
        page.wait_for_url("**/register")
        page.get_by_role("button", name="Create account").click()
        for msg in ["Enter your full name.", "Enter your email address.", "Enter your password.", "Enter the password again.", "Please confirm that you understand"]:
            expect(page.get_by_text(msg)).to_be_visible()
        page.get_by_label("Full name").fill("Utsho Kumar Dey")
        page.get_by_label("Email").fill("utsho@simplici")
        page.get_by_label("Password", exact=True).fill("Simplici@2026")
        page.get_by_label("Confirm password").fill("Simplici@2025")
        page.get_by_role("button", name="Create account").click()
        expect(page.get_by_text("Enter a valid email address")).to_be_visible()
        expect(page.get_by_text("The passwords do not match.")).to_be_visible()
        expect(page.get_by_text("Strong", exact=True)).to_be_visible()
        shot(page, "03b_register_validation", full=True)

    @step("Duplicate email is reported on the email field (409 EMAIL_EXISTS)")
    def _():
        page.get_by_label("Email").fill("rahim@simplici.test")
        page.get_by_label("Confirm password").fill("Simplici@2026")
        page.get_by_label("I understand").check()
        page.get_by_role("button", name="Create account").click()
        expect(page.get_by_text("This email is already registered")).to_be_visible()

    @step("Register a new user, auto login, empty dashboard")
    def _():
        page.get_by_label("Email").fill("utsho@simplici.test")
        shot(page, "03_register", full=True)
        page.get_by_role("button", name="Create account").click()
        page.wait_for_url("**/dashboard")
        expect(page.get_by_role("heading", name="Hello, Utsho")).to_be_visible()
        expect(page.get_by_text("Nothing here yet")).to_be_visible()
        shot(page, "04b_dashboard_empty")

    @step("New Document validation")
    def _():
        page.get_by_role("link", name="New Document").first.click()
        page.wait_for_url("**/documents/new")
        page.get_by_role("button", name="Upload document").click()
        expect(page.get_by_text("Choose a PDF, JPG or PNG file.")).to_be_visible()
        expect(page.get_by_text("Choose the document type.")).to_be_visible()
        page.locator("input[type=file]").set_input_files({"name": "notes.docx", "mimeType": "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "buffer": b"PK fake"})
        expect(page.get_by_text("Only PDF, JPG and PNG files are accepted.")).to_be_visible()
        shot(page, "05b_new_document_validation", full=True)

    @step("Upload a PDF (multipart, API-08) and open the split view with the original file")
    def _():
        page.locator("input[type=file]").set_input_files(str(SAMPLES / "scholarship_notice_2026_sample.pdf"))
        page.get_by_label("Title (optional)").fill("Scholarship Notice 2026")
        page.get_by_text("Policy or notice", exact=True).click()
        page.get_by_role("radio", name="Bangla").click()
        page.get_by_role("radio", name="Beginner").click()
        shot(page, "05_new_document", full=True)
        page.get_by_role("button", name="Upload document").click()
        page.wait_for_url(re.compile(r".*/documents/[0-9a-f-]{36}$"))
        doc_ids["pdf"] = page.url.rsplit("/", 1)[1]
        expect(page.get_by_role("heading", name="Scholarship Notice 2026")).to_be_visible()
        expect(page.locator("iframe")).to_be_visible()
        expect(page.get_by_text("The document was uploaded.")).to_be_visible()
        page.wait_for_timeout(1500)
        shot(page, "06_document_pdf_split_view", full=True, keep_toasts=True)

    @step("Upload an image (medical)")
    def _():
        page.goto(BASE + "/documents/new")
        page.locator("input[type=file]").set_input_files(str(SAMPLES / "blood_test_report_sample.png"))
        page.get_by_label("Title (optional)").fill("Blood Test Report")
        page.get_by_text("Medical report", exact=True).click()
        page.get_by_role("button", name="Upload document").click()
        page.wait_for_url(re.compile(r".*/documents/[0-9a-f-]{36}$"))
        doc_ids["image"] = page.url.rsplit("/", 1)[1]
        expect(page.get_by_role("img", name="Original image of Blood Test Report")).to_be_visible()
        shot(page, "07_document_image", full=True)

    @step("Paste text (JSON, API-08) and read paragraphs from API-11")
    def _():
        page.goto(BASE + "/documents/new?mode=text")
        page.get_by_label("Text").fill("Too short")
        page.get_by_text("Academic", exact=True).click()
        page.get_by_role("button", name="Upload document").click()
        expect(page.get_by_text("Paste at least 20 characters of text.")).to_be_visible()
        page.get_by_label("Text").fill(DEEP)
        page.get_by_label("Title (optional)").fill("Deep Learning Lecture Notes Week 3")
        page.get_by_role("radio", name="University").click()
        page.get_by_role("button", name="Upload document").click()
        page.wait_for_url(re.compile(r".*/documents/[0-9a-f-]{36}$"))
        doc_ids["text"] = page.url.rsplit("/", 1)[1]
        expect(page.get_by_text("Paragraph 1", exact=True)).to_be_visible()
        page.get_by_role("tab", name="3", exact=True).click()
        expect(page.get_by_text("Pooling layers reduce")).to_be_visible()
        page.get_by_role("tab", name="Glossary").click()
        expect(page.get_by_text("Difficult words with easy meanings")).to_be_visible()
        page.get_by_role("tab", name="Summary").click()
        shot(page, "08_document_text_split_view", full=True)

    @step("Second pasted document and one to delete")
    def _():
        for title, text, domain in [("Admission Circular Spring 2027", CIRCULAR, "Policy or notice"), ("Draft to delete", "This short draft will be deleted during the test of the delete flow.", "Academic")]:
            page.goto(BASE + "/documents/new?mode=text")
            page.get_by_label("Text").fill(text)
            page.get_by_label("Title (optional)").fill(title)
            page.get_by_text(domain, exact=True).click()
            page.get_by_role("button", name="Upload document").click()
            page.wait_for_url(re.compile(r".*/documents/[0-9a-f-]{36}$"))

    @step("Dashboard shows real counts and recent documents (API-09)")
    def _():
        page.get_by_role("link", name="Dashboard").first.click()
        expect(page.get_by_text("Documents in total")).to_be_visible()
        expect(page.locator("table tbody tr")).to_have_count(5)
        expect(page.locator("table").get_by_text("Scholarship Notice 2026")).to_be_visible()
        shot(page, "04_dashboard", full=True)

    @step("History: search, domain filter, clear filters")
    def _():
        page.goto(BASE + "/history")
        expect(page.locator("table tbody tr")).to_have_count(5)
        shot(page, "09_history")
        page.get_by_placeholder("Search by title").fill("notice")
        expect(page.locator("table tbody tr")).to_have_count(1)
        assert "search=notice" in page.url
        page.get_by_placeholder("Search by title").fill("")
        page.get_by_label("Domain").select_option("medical")
        expect(page.locator("table tbody tr")).to_have_count(1)
        expect(page.locator("table")).to_contain_text("Blood Test Report")
        page.get_by_label("Domain").select_option("")
        page.get_by_placeholder("Search by title").fill("nothing-matches-this")
        expect(page.get_by_text("No documents match")).to_be_visible()
        shot(page, "09c_history_no_match")
        page.get_by_role("button", name="Clear filters").click()
        expect(page.locator("table tbody tr")).to_have_count(5)

    @step("Delete with confirmation dialog (API-13)")
    def _():
        row = page.locator("tr", has_text="Draft to delete")
        row.get_by_role("button", name="Delete").click()
        expect(page.get_by_role("dialog")).to_contain_text("Delete this document?")
        shot(page, "09b_history_delete_confirm")
        page.get_by_role("dialog").get_by_role("button", name="Cancel").click()
        expect(page.locator("table tbody tr")).to_have_count(5)
        row.get_by_role("button", name="Delete").click()
        page.get_by_role("dialog").get_by_role("button", name="Delete").click()
        expect(page.get_by_text("The document was deleted.")).to_be_visible()
        expect(page.locator("table tbody tr")).to_have_count(4)

    @step("Chat page loads the document")
    def _():
        page.goto(f"{BASE}/documents/{doc_ids['pdf']}/chat")
        expect(page.get_by_role("heading", name="Chat with document")).to_be_visible()
        expect(page.get_by_text("Scholarship Notice 2026")).to_be_visible()
        shot(page, "10_chat")

    @step("Unknown document id shows not found")
    def _():
        page.goto(BASE + "/documents/00000000-0000-4000-8000-0000000000a1")
        expect(page.get_by_text("Document not found")).to_be_visible()

    @step("Profile: save preferences, wrong current password, change password")
    def _():
        page.goto(BASE + "/profile")
        expect(page.get_by_label("Email (cannot be changed)")).to_have_value("utsho@simplici.test")
        page.get_by_role("radio", name="English").click()
        page.get_by_role("radio", name="University").click()
        page.get_by_role("button", name="Save").nth(1).click()
        expect(page.get_by_text("Your preferences were saved.")).to_be_visible()
        page.get_by_label("Current password").fill("NotMyPassword1")
        page.get_by_label("New password").fill("Simplici@2027")
        page.get_by_label("Confirm password").fill("Simplici@2027")
        page.get_by_role("button", name="Update password").click()
        expect(page.get_by_text("The password is not correct.")).to_be_visible()
        shot(page, "11_profile", full=True, keep_toasts=True)
        page.get_by_label("Current password").fill("Simplici@2026")
        page.get_by_role("button", name="Update password").click()
        expect(page.get_by_text("Your password was changed.")).to_be_visible()
        page.get_by_role("radio", name="Bangla").click()
        page.get_by_role("radio", name="Beginner").click()
        page.get_by_role("button", name="Save").nth(1).click()
        expect(page.get_by_text("Your preferences were saved.")).to_be_visible()

    @step("Delete-account dialog asks for the password")
    def _():
        page.get_by_role("button", name="Delete account and data").click()
        expect(page.get_by_role("dialog")).to_contain_text("Delete your account?")
        page.get_by_role("dialog").get_by_role("button", name="Delete account and data").click()
        expect(page.get_by_role("dialog").get_by_text("Enter your password.")).to_be_visible()
        shot(page, "11b_profile_delete_dialog")
        page.get_by_role("dialog").get_by_role("button", name="Cancel").click()

    @step("A User opening /admin sees 403")
    def _():
        page.goto(BASE + "/admin")
        expect(page.get_by_text("Access denied")).to_be_visible()
        shot(page, "12_forbidden")

    @step("Bangla interface")
    def _():
        page.goto(BASE + "/dashboard")
        page.get_by_role("radio", name="BN").click()
        expect(page.get_by_role("heading", name="হ্যালো, Utsho")).to_be_visible()
        shot(page, "13_dashboard_bangla")
        page.goto(BASE + "/history")
        shot(page, "13b_history_bangla")
        page.get_by_role("radio", name="EN").click()

    @step("Logout ends the session and protects pages again")
    def _():
        page.goto(BASE + "/dashboard")
        page.get_by_role("button", name="Account menu").click()
        page.get_by_role("menuitem", name="Log out").click()
        page.wait_for_url("**/login")
        expect(page.get_by_text("You have logged out.")).to_be_visible()
        page.goto(BASE + "/history")
        page.wait_for_url("**/login")

    @step("Login returns to the page that was asked for")
    def _():
        page.get_by_label("Email").fill("utsho@simplici.test")
        page.get_by_label("Password", exact=True).fill("Simplici@2027")
        page.get_by_role("button", name="Log in", exact=True).click()
        page.wait_for_url("**/history")

    @step("A broken token is rejected and the user is sent to Login")
    def _():
        page.evaluate("localStorage.setItem('simplici.token', 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJ4IiwiZXhwIjo5OTk5OTk5OTk5fQ.bad')")
        page.goto(BASE + "/dashboard")
        page.wait_for_url("**/login")
        assert page.evaluate("localStorage.getItem('simplici.token')") is None

    # Second browser: Nusrat is logged in while the admin deactivates her account.
    ctx2 = browser.new_context(viewport={"width": 1440, "height": 900}, locale="en-GB", timezone_id="Asia/Dhaka")
    ctx2.set_default_timeout(15000)
    nusrat = ctx2.new_page(); watch(nusrat, "nusrat")

    @step("Nusrat logs in (seed user)")
    def _():
        nusrat.goto(BASE + "/login")
        nusrat.get_by_label("Email").fill("nusrat@simplici.test")
        nusrat.get_by_label("Password", exact=True).fill("Password@123")
        nusrat.get_by_role("button", name="Log in", exact=True).click()
        nusrat.wait_for_url("**/dashboard")
        expect(nusrat.locator("table").get_by_text("Blood test report (sample)")).to_be_visible()

    admin = page

    @step("Admin logs in and lands on the admin dashboard (API-26)")
    def _():
        admin.goto(BASE + "/")
        admin.get_by_role("link", name="Log in").click()
        admin.wait_for_url("**/login")
        admin.get_by_label("Email").fill("admin@simplici.test")
        admin.get_by_label("Password", exact=True).fill("Admin@12345")
        admin.get_by_role("button", name="Log in", exact=True).click()
        admin.wait_for_url("**/admin")
        expect(admin.get_by_role("heading", name="Admin dashboard")).to_be_visible()
        expect(admin.get_by_text("Activity over time")).to_be_visible()
        admin.wait_for_timeout(1200)
        shot(admin, "14_admin_dashboard", full=True)
        admin.get_by_role("button", name="Show as table").click()
        expect(admin.locator("table")).to_be_visible()
        admin.get_by_role("button", name="Show as chart").click()

    @step("Admin users: search and deactivate with confirmation (API-30, API-31)")
    def _():
        admin.get_by_role("link", name="Users").first.click()
        admin.wait_for_url("**/admin/users")
        expect(admin.locator("table tbody tr")).to_have_count(4)
        expect(admin.locator("tr", has_text="Platform Admin")).to_contain_text("You")
        row = admin.locator("tr", has_text="Nusrat Jahan")
        row.get_by_role("button", name="Deactivate").click()
        expect(admin.get_by_role("dialog")).to_contain_text("Deactivate Nusrat Jahan?")
        shot(admin, "15b_admin_deactivate_confirm")
        admin.get_by_role("dialog").get_by_role("button", name="Deactivate").click()
        expect(admin.get_by_text("Nusrat Jahan was deactivated.")).to_be_visible()
        expect(row).to_contain_text("Deactivated")
        shot(admin, "15_admin_users", keep_toasts=True)

    @step("Deactivated user is logged out on the next request (403 ACCOUNT_DEACTIVATED)")
    def _():
        nusrat.get_by_role("link", name="History").first.click()
        nusrat.wait_for_url("**/login")
        expect(nusrat.get_by_text("This account has been deactivated.")).to_be_visible()

    @step("Admin reactivates the user; filters work")
    def _():
        row = admin.locator("tr", has_text="Nusrat Jahan")
        row.get_by_role("button", name="Reactivate").click()
        admin.get_by_role("dialog").get_by_role("button", name="Reactivate").click()
        expect(admin.get_by_text("Nusrat Jahan was reactivated.")).to_be_visible()
        admin.get_by_placeholder("Search by name or email").fill("rahim")
        expect(admin.locator("table tbody tr")).to_have_count(1)
        admin.get_by_placeholder("Search by name or email").fill("")
        admin.get_by_label("Role").select_option("admin")
        expect(admin.locator("table tbody tr")).to_have_count(1)
        admin.get_by_label("Role").select_option("")

    @step("A user deletes the account with the password (API-07)")
    def _():
        c = browser.new_context(viewport={"width": 1440, "height": 900}, locale="en-GB")
        c.set_default_timeout(15000)
        q = c.new_page(); watch(q, "temp")
        q.goto(BASE + "/register")
        q.get_by_label("Full name").fill("Temporary Tester")
        q.get_by_label("Email").fill("temp@simplici.test")
        q.get_by_label("Password", exact=True).fill("Temp@Pass123")
        q.get_by_label("Confirm password").fill("Temp@Pass123")
        q.get_by_label("I understand").check()
        q.get_by_role("button", name="Create account").click()
        q.wait_for_url("**/dashboard")
        q.goto(BASE + "/profile")
        q.get_by_role("button", name="Delete account and data").click()
        dlg = q.get_by_role("dialog")
        dlg.get_by_label("Password").fill("Wrong@Pass123")
        dlg.get_by_role("button", name="Delete account and data").click()
        expect(dlg.get_by_text("The password is not correct.")).to_be_visible()
        dlg.get_by_label("Password").fill("Temp@Pass123")
        dlg.get_by_role("button", name="Delete account and data").click()
        q.wait_for_url(BASE + "/")
        expect(q.get_by_text("Your account and data were deleted.")).to_be_visible()
        q.goto(BASE + "/login")
        q.get_by_label("Email").fill("temp@simplici.test")
        q.get_by_label("Password", exact=True).fill("Temp@Pass123")
        q.get_by_role("button", name="Log in", exact=True).click()
        expect(q.get_by_role("alert")).to_contain_text("Wrong email or password")
        c.close()

    @step("No page is wider than the screen (mobile 390 px)")
    def _():
        c = browser.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True, locale="en-GB")
        c.set_default_timeout(15000)
        q = c.new_page()
        q.goto(BASE + "/login")
        q.get_by_label("Email").fill("admin@simplici.test"); q.get_by_label("Password", exact=True).fill("Admin@12345")
        q.get_by_role("button", name="Log in", exact=True).click(); q.wait_for_url("**/admin")
        wide = []
        for path in ["/", "/dashboard", "/documents/new", "/history", "/profile", "/admin", "/admin/users", f"/documents/{doc_ids['pdf']}", f"/documents/{doc_ids['text']}/chat"]:
            q.goto(BASE + path); q.wait_for_timeout(1200)
            w = q.evaluate("document.documentElement.scrollWidth")
            if w > 390: wide.append((path, w))
        c.close()
        assert not wide, wide

    @step("Unknown route shows 404")
    def _():
        admin.goto(BASE + "/this-page-does-not-exist")
        expect(admin.get_by_text("Page not found")).to_be_visible()
        shot(admin, "16_not_found")

    ctx2.close()

    # Responsive views of the same running app
    def responsive(name, viewport, mobile):
        c = browser.new_context(viewport=viewport, is_mobile=mobile, has_touch=mobile, device_scale_factor=2 if mobile else 1, locale="en-GB", timezone_id="Asia/Dhaka")
        c.set_default_timeout(15000)
        pg = c.new_page(); watch(pg, name)
        return c, pg

    @step("Mobile views (390 x 844)")
    def _():
        c, m = responsive("mobile", {"width": 390, "height": 844}, True)
        m.goto(BASE + "/"); expect(m.get_by_text("Server online")).to_be_visible(); shot(m, "m01_home")
        m.goto(BASE + "/login"); shot(m, "m02_login")
        m.get_by_label("Email").fill("utsho@simplici.test")
        m.get_by_label("Password", exact=True).fill("Simplici@2027")
        m.get_by_role("button", name="Log in", exact=True).click()
        m.wait_for_url("**/dashboard")
        expect(m.get_by_role("navigation", name="Main navigation").last).to_be_visible()
        shot(m, "m03_dashboard")
        m.evaluate("window.scrollTo(0, 620)"); shot(m, "m03b_dashboard_recent")
        m.goto(BASE + "/documents/new"); shot(m, "m04_new_document")
        m.evaluate("window.scrollTo(0, 560)"); shot(m, "m04b_new_document_settings")
        m.goto(f"{BASE}/documents/{doc_ids['text']}"); expect(m.get_by_text("Paragraph 1", exact=True)).to_be_visible(); shot(m, "m05_document")
        assert m.evaluate("document.documentElement.scrollWidth") <= 390, "page wider than the phone"
        m.get_by_role("tab", name="Summary").scroll_into_view_if_needed(); m.evaluate("window.scrollBy(0, -80)"); shot(m, "m05b_document_result")
        m.goto(BASE + "/history"); expect(m.locator("ul").get_by_text("Scholarship Notice 2026")).to_be_visible(); shot(m, "m06_history")
        m.goto(BASE + "/profile"); shot(m, "m07_profile")
        m.get_by_role("button", name="Account menu").click(); shot(m, "m08_user_menu")
        c.close()

    @step("Tablet views (820 x 1180)")
    def _():
        c, tb = responsive("tablet", {"width": 820, "height": 1180}, True)
        tb.goto(BASE + "/login")
        tb.get_by_label("Email").fill("admin@simplici.test")
        tb.get_by_label("Password", exact=True).fill("Admin@12345")
        tb.get_by_role("button", name="Log in", exact=True).click()
        tb.wait_for_url("**/admin"); expect(tb.get_by_text("Activity over time")).to_be_visible(); tb.wait_for_timeout(1000)
        shot(tb, "t01_admin_dashboard")
        tb.goto(BASE + "/admin/users"); expect(tb.locator("table tbody tr")).to_have_count(4); shot(tb, "t02_admin_users")
        c.close()
        c, tb = responsive("tablet", {"width": 820, "height": 1180}, True)
        tb.goto(BASE + "/login")
        tb.get_by_label("Email").fill("utsho@simplici.test")
        tb.get_by_label("Password", exact=True).fill("Simplici@2027")
        tb.get_by_role("button", name="Log in", exact=True).click()
        tb.wait_for_url("**/dashboard"); shot(tb, "t03_dashboard")
        tb.goto(BASE + "/history"); expect(tb.locator("table tbody tr")).to_have_count(4); shot(tb, "t04_history")
        c.close()

    browser.close()

(SHOTS / "api_log.json").write_text(json.dumps(api_log, indent=1))
print("\nconsole errors:", len(console_errors))
for e in console_errors: print("  ", e[:300])
fails = [n for s, n in results if s == "FAIL"]
print(f"\n{len(results) - len(fails)} passed, {len(fails)} failed")
sys.exit(1 if fails else 0)
