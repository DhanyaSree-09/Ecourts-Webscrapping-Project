# ⚖️ eCourts Web Scraping Project

This project automates the process of fetching **Cause Lists** from the official [eCourts India portal](https://services.ecourts.gov.in/).  
Built with **Python** and **Selenium**, it enables users to select a **State**, **District**, **Court Complex**, and **Date** to retrieve the cause list dynamically.  
Users can also view **detailed case information** interactively and save it for reference.

---

## 🚀 Features

- 🔍 Interactive selection of **State**, **District**, **Court Complex**, and **Court**
- 📅 Dynamic date input for cause list fetching
- 🔐 Handles captcha input manually
- ⚖️ Supports both **Civil** and **Criminal** case types
- 📄 Fetches and displays cause list results in a clean format
- 💾 Saves both **cause list summary** and **detailed case info** to `.txt` files
- 🧠 Intelligent waits and error handling for stable performance

---

## 🛠️ Technologies Used

- **Python 3**
- **Selenium WebDriver**
- **Webdriver Manager for Chrome**
- **Time, OS, and WebDriverWait utilities**

---

## 🧩 How It Works

1. The script opens the [eCourts website](https://services.ecourts.gov.in/ecourtindia_v6/).
2. Prompts the user to select the **State** and **District**.
3. Automatically loads available **Court Complexes** and **Courts**.
4. Accepts a **date input** for which the cause list is required.
5. Displays captcha image and allows manual input.
6. Submits the form and fetches **case listings**.
7. Lets the user pick any case to **view full details**.
8. Saves all fetched data to:
   - `cause_list_results.txt` → for cause list summary
   - `selected_case_details.txt` → for chosen case details

---
