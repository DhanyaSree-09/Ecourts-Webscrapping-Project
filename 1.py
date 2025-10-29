from selenium import webdriver
import time
from selenium.webdriver.chrome.service import Service
from selenium.webdriver.support.ui import Select, WebDriverWait
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.common.by import By
from webdriver_manager.chrome import ChromeDriverManager

# ----------------------------
# Setup Chrome WebDriver
# ----------------------------
options = webdriver.ChromeOptions()
# options.add_argument("--headless")  # Uncomment if you want to run in background
options.add_argument("--disable-gpu")
options.add_argument("--no-sandbox")
options.add_argument("--window-size=1920,1080")

service = Service(ChromeDriverManager().install())
driver = webdriver.Chrome(service=service, options=options)

# ----------------------------
# Open eCourts main site (to maintain session and captcha sync)
# ----------------------------
driver.get("https://services.ecourts.gov.in/ecourtindia_v6/")
time.sleep(2)

# Navigate to the "Cause List" section
cause_list_link = WebDriverWait(driver, 10).until(
    EC.element_to_be_clickable((By.LINK_TEXT, "Cause List"))
)
driver.execute_script("arguments[0].click();", cause_list_link)

# ----------------------------
# 1. Select State
# ----------------------------
state_name = input("Enter the state name : ").strip()
state_dropdown = Select(WebDriverWait(driver, 10).until(
    EC.presence_of_element_located((By.ID, "sess_state_code"))
))
state_dropdown.select_by_visible_text(state_name)

# ----------------------------
# 2. Select District
# ----------------------------
district_dropdown = WebDriverWait(driver, 10).until(
    EC.presence_of_element_located((By.ID, "sess_dist_code"))
)
WebDriverWait(driver, 10).until(
    lambda d: len(Select(d.find_element(By.ID, "sess_dist_code")).options) > 1
)

districts = [opt.text for opt in Select(district_dropdown).options if opt.text.strip() and opt.text != "Select district"]

print(f"\nDistricts in {state_name}:")
for district in districts:
    print("-", district)

selected_district = input("\nEnter the district name from the above list: ").strip()
Select(district_dropdown).select_by_visible_text(selected_district)

# ----------------------------
# 3. Select Court Complex
# ----------------------------
time.sleep(3)
court_complex_dropdown = WebDriverWait(driver, 10).until(
    EC.presence_of_element_located((By.ID, "court_complex_code"))
)
select_court_complex = Select(court_complex_dropdown)

court_complex_options = [opt.text for opt in select_court_complex.options if opt.text.strip() and "Select" not in opt.text]
if not court_complex_options:
    print("No court complexes found.")
    driver.quit()
    exit()

print("\nAvailable Court Complexes:")
for i, cc in enumerate(court_complex_options, 1):
    print(f"{i}. {cc}")

choice = input("\nEnter the number or name of the court complex: ").strip()
if choice.isdigit():
    selected_complex = court_complex_options[int(choice) - 1]
else:
    selected_complex = next((cc for cc in court_complex_options if choice.lower() in cc.lower()), None)

if not selected_complex:
    print("Invalid court complex selection.")
    driver.quit()
    exit()

select_court_complex.select_by_visible_text(selected_complex)
print(f"Selected Court Complex: {selected_complex}")

# ----------------------------
# 4. Select Court
# ----------------------------
time.sleep(3)
WebDriverWait(driver, 10).until(
    lambda d: len(Select(d.find_element(By.ID, "CL_court_no")).options) > 1
)
select_court = Select(WebDriverWait(driver, 10).until(
    EC.presence_of_element_located((By.ID, "CL_court_no"))
))

courts = [opt.text for opt in select_court.options if opt.text.strip() and "Select" not in opt.text]
if not courts:
    print("No courts available.")
    driver.quit()
    exit()

print("\nAvailable Courts:")
for i, ct in enumerate(courts, 1):
    print(f"{i}. {ct}")

choice = input("\nEnter the number or name of the court: ").strip()
if choice.isdigit():
    selected_court = courts[int(choice) - 1]
else:
    selected_court = next((ct for ct in courts if choice.lower() in ct.lower()), None)

if not selected_court:
    print("Invalid court selection.")
    driver.quit()
    exit()

select_court.select_by_visible_text(selected_court)
print(f"Selected Court: {selected_court}")

# ----------------------------
# 5. Enter Date
# ----------------------------
try:
    date_input = WebDriverWait(driver, 10).until(
        EC.presence_of_element_located((By.ID, "causelist_date"))
    )
    input_date = input("\nEnter the date (dd-mm-yyyy): ").strip()
    driver.execute_script("arguments[0].removeAttribute('readonly')", date_input)
    date_input.clear()
    date_input.send_keys(input_date)
    print(f"Date entered: {input_date}")
except Exception as e:
    print("Could not find or set the date field:", e)
    driver.quit()
    exit()

# ----------------------------
# 6. Handle Captcha
# ----------------------------
try:
    captcha_img = WebDriverWait(driver, 10).until(
        EC.presence_of_element_located((By.ID, "captcha_image"))
    )
    captcha_src = captcha_img.get_attribute("src")
    print("\nPlease view captcha in the browser window.")
    captcha_text = input("Enter captcha exactly as shown: ").strip()
    captcha_input = driver.find_element(By.ID, "cause_list_captcha_code")
    captcha_input.clear()
    captcha_input.send_keys(captcha_text)
    print("Captcha entered.")
except Exception as e:
    print("Failed to process captcha:", e)
    driver.quit()
    exit()

# ----------------------------
# 7. Select Civil or Criminal Case Type
# ----------------------------
def click_case_type(case_type):
    targets = []
    if case_type == "civil":
        targets.append((By.XPATH, "//button[contains(translate(.,'ABCDEFGHIJKLMNOPQRSTUVWXYZ','abcdefghijklmnopqrstuvwxyz'),'civil')]"))
    else:
        targets.append((By.XPATH, "//button[contains(translate(.,'ABCDEFGHIJKLMNOPQRSTUVWXYZ','abcdefghijklmnopqrstuvwxyz'),'criminal')]"))
    for by, sel in targets:
        try:
            el = WebDriverWait(driver, 4).until(EC.element_to_be_clickable((by, sel)))
            driver.execute_script("arguments[0].click();", el)
            time.sleep(0.6)
            return True
        except:
            continue
    try:
        if case_type == "civil":
            driver.execute_script("if(typeof showCivil==='function'){showCivil();}")
        else:
            driver.execute_script("if(typeof showCriminal==='function'){showCriminal();}")
        time.sleep(0.8)
        return True
    except:
        return False

case_type = input("\nEnter case type (civil/criminal): ").strip().lower()
if not click_case_type(case_type):
    print("Failed to select case type.")
    driver.quit()
    exit()

# ----------------------------
# Summary before submission
# ----------------------------
print("\n================= SUMMARY =================")
print(f"State: {state_name}")
print(f"District: {selected_district}")
print(f"Court Complex: {selected_complex}")
print(f"Court: {selected_court}")
print(f"Date: {input_date}")
print(f"Case Type: {case_type}")
print("===========================================\n")

confirm = input("Do you want to proceed with these details? (yes/no): ").strip().lower()
if confirm != "yes":
    print("❌ Cancelled by user.")
    driver.quit()
    exit()

# ----------------------------
# 8. Submit the form
# ----------------------------
try:
    search_button = WebDriverWait(driver, 10).until(
        EC.element_to_be_clickable((By.XPATH, "//button[contains(.,'Search')]"))
    )
    driver.execute_script("arguments[0].click();", search_button)
    print("Form submitted successfully.")
except Exception as e:
    print("Could not submit the form automatically. Trying fallback...")
    try:
        driver.execute_script("document.querySelector('button.btn-primary').click();")
        print("Fallback click worked.")
    except Exception as e2:
        print("Still failed to submit form:", e2)
        driver.quit()
        exit()

# ----------------------------
# 9. Wait for and save results
# ----------------------------
try:
    WebDriverWait(driver, 20).until(
        EC.presence_of_element_located((By.XPATH, "//table[contains(@class,'table')]//tr"))
    )

    rows = driver.find_elements(By.XPATH, "//table[contains(@class,'table')]//tr")
    print("\nFetched Cause List Results:\n")
    for r in rows:
        print(r.text)

    with open("cause_list_results.txt", "w", encoding="utf-8") as f:
        for r in rows:
            f.write(r.text + "\n")

    print("\n✅ Results saved successfully as 'cause_list_results.txt'.")

    # ----------------------------
    # View Case Details (Interactive Selection)
    # ----------------------------
    case_links = driver.find_elements(By.XPATH, "//a[contains(text(),'View')]")

    if not case_links:
        print("\nNo clickable case links found.")
    else:
        print("\nAvailable Cases:")
        case_dict = {}

        for idx, link in enumerate(case_links, 1):
            case_row = link.find_element(By.XPATH, "./ancestor::tr").text
            print(f"{idx}. {case_row}")
            case_dict[str(idx)] = link

        choice = input("\nEnter the number of the case you want to view details of: ").strip()

        if choice not in case_dict:
            print("❌ Invalid selection. Exiting.")
            driver.quit()
            exit()

        selected_link = case_dict[choice]
        driver.execute_script("arguments[0].click();", selected_link)
        print("\n🔍 Opening case details page...")

        # Wait for case detail page to load fully
        WebDriverWait(driver, 20).until(
            EC.presence_of_element_located((By.TAG_NAME, "body"))
        )
        time.sleep(2)

        # Extract detailed info
        case_details_text = driver.find_element(By.TAG_NAME, "body").text
        print("\n===== CASE DETAILS =====")
        print(case_details_text[:2000])  # limit preview in console

        # Save full details to text file
        with open("selected_case_details.txt", "w", encoding="utf-8") as f:
            f.write(case_details_text)

        print("\n✅ Case details saved successfully as 'selected_case_details.txt'.")

except Exception as e:
    print("⚠️ Could not fetch or open case details:", e)

input("\nPress Enter to close browser...")
driver.quit()
