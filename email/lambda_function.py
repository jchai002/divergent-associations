
import os
import secrets
import json
import email
from email import policy
from email.parser import BytesParser
import boto3
import random
import string
import requests
from bs4 import BeautifulSoup
from email import message_from_string
import time
import base64
import re
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from email.mime.application import MIMEApplication

# Initialize SES client
ses_client = boto3.client('ses')
base_url = os.getenv("SITE_BASE_URL", "http://localhost:8000").rstrip("/")

def clean_html_tags(text):
    """Clean HTML tags from the email content"""
    if not text:
        return ""
    soup = BeautifulSoup(text, 'html.parser')
    return soup.get_text(separator=' ', strip=True)

def extract_email_addresses(text):
    """Extract email addresses from the email content"""
    if not text:
        return []

    # Regular expression pattern for email addresses
    email_pattern = r'\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b'

    # Find all email addresses in the text
    email_addresses = re.findall(email_pattern, text)

    # Define excluded email addresses
    excluded_emails = {value.strip().lower() for value in os.getenv('EMAIL_EXCLUDED_RECIPIENTS', '').split(',') if value.strip()}

    # Remove duplicates and excluded emails while preserving order
    unique_emails = []
    for email in email_addresses:
        if email not in unique_emails and email.lower() not in excluded_emails:
            unique_emails.append(email)

    return unique_emails

def extract_order_number(subject):
    """Extract order number from email subject"""
    if not subject:
        return None

    # Regular expression pattern to find order number in parentheses
    # Matches patterns like (100025), (123456), etc.
    order_pattern = r'\((\d+)\)'

    match = re.search(order_pattern, subject)
    if match:
        return match.group(1)  # Return the number without parentheses

    return None

def extract_table_info(raw_email_body):
    """Extract table data from the raw email content"""
    try:
        # Convert bytes to string if needed
        if isinstance(raw_email_body, bytes):
            email_content = raw_email_body.decode('utf-8', errors='ignore')
        else:
            email_content = str(raw_email_body)

        # Parse HTML with BeautifulSoup
        soup = BeautifulSoup(email_content, 'html.parser')

        # Find the main table that contains product information
        # Look for table with Product, Quantity, Price headers
        tables = soup.find_all('table')

        for table in tables:
            # Check if this table has the product structure we're looking for
            headers = table.find_all(['th', 'td'])
            header_text = ' '.join([h.get_text(strip=True) for h in headers[:3]])

            if 'Product' in header_text and 'Quantity' in header_text and 'Price' in header_text:
                return extract_table_data_from_html(table)

        # If no structured table found, try to extract from text
        clean_content = clean_html_tags(email_content)
        return extract_table_data_from_text(clean_content)

    except Exception as e:
        print(f"Error extracting table info: {e}")
        return []

def extract_table_data_from_html(table):
    """Extract table data from HTML table structure"""
    rows = table.find_all('tr')
    products = []

    for row in rows:
        cells = row.find_all('td')
        if len(cells) >= 3:
            # Extract text from each cell and clean it up
            product_cell = cells[0].get_text(strip=True)
            quantity_cell = cells[1].get_text(strip=True)
            price_cell = cells[2].get_text(strip=True)

            # Clean up product name: remove extra whitespace, \r, \n
            product_clean = ' '.join(product_cell.replace('\r', ' ').replace('\n', ' ').split())

            # Skip header row and summary rows
            if (product_clean.lower() in ['product', 'subtotal:', 'payment method:', 'total:'] or
                'subtotal' in product_clean.lower() or
                'total' in product_clean.lower() or
                'payment' in product_clean.lower() or
                product_clean == ''):
                continue

            # Check if this looks like a valid product row
            # Product should have content, quantity should be a number, price should have content
            if (product_clean and
                quantity_cell and
                price_cell and
                # Quantity should be numeric (or contain numbers)
                any(char.isdigit() for char in quantity_cell) and
                # Price should contain numbers or currency symbols
                any(char.isdigit() or char in '$€£¥' for char in price_cell)):

                # Clean up the price (remove extra spaces and normalize)
                price_clean = price_cell.replace('$', '').strip()

                products.append((product_clean, quantity_cell, price_clean))
                print(f"Found product: {product_clean} | Quantity: {quantity_cell} | Price: {price_clean}")

    return products

def extract_table_data_from_text(text):
    """Extract table data from plain text (fallback method)"""
    lines = text.split('\n')
    table_lines = []
    in_table = False

    for line in lines:
        line = line.strip()
        if not line:
            continue

        # Detect start of the table (Product, Quantity, Price)
        if any(keyword in line for keyword in ['Product', 'Quantity', 'Price']):
            in_table = True

        if in_table:
            table_lines.append(line)

        # Detect end of the table (e.g., Billing address)
        if 'Billing address' in line or 'Process your orders' in line:
            break

    organized_table = []
    i = 0
    while i < len(table_lines):
        line = table_lines[i].strip()

        if line in ['Product', 'Quantity', 'Price']:
            i += 1
            continue

        if any(keyword in line for keyword in ['Moms.com', 'Viking', 'CHARGE+', 'Heed the Market']):
            product = line
            quantity = table_lines[i + 1].strip() if i + 1 < len(table_lines) else 'N/A'
            price = table_lines[i + 2].strip() if i + 2 < len(table_lines) else 'N/A'
            organized_table.append((product, quantity, price))
            i += 3
        else:
            i += 1

    return organized_table

def create_instructor_account(first_name, last_name, email, password, student_session_limit, created_session_limit,is_trial_instructor):
    """Create an instructor account by sending a request to the API"""
    url = base_url+"/api/instructor-sign-up/"
    payload = {
        "instructor": {
            "first_name": first_name,
            "last_name": last_name,
            "email": email,
            "student_session_limit": student_session_limit,
            "created_session_limit": created_session_limit,
            "is_trial_instructor": is_trial_instructor
        },
        "password": password
    }

    headers = {"Content-Type": "application/json"}
    response = requests.post(url, json=payload, headers=headers, timeout=30)

    if response.status_code == 201:
        return response.json()
    else:
        print(f"Error creating instructor account: {response.status_code}")
        return None

def generate_random_fake_code_email():
    """Generate a random fake email"""
    random_code = ''.join(random.choices(string.ascii_uppercase + string.digits, k=10))
    return random_code

def generate_random_password():
    """Generate a random password"""
    password = secrets.token_urlsafe(18)
    return password

def send_email_notification(subject, body, recipient):
    """Send an email notification using SES with raw email method"""
    pdf_files = [value.strip() for value in os.getenv('EMAIL_ATTACHMENTS', '').split(',') if value.strip()]

    # Create MIME multipart message
    msg = MIMEMultipart()
    msg['Subject'] = subject
    msg['From'] = os.environ['DEFAULT_FROM_EMAIL']
    msg['To'] = recipient

    # Add email body
    body_part = MIMEText(body, 'plain', 'utf-8')
    msg.attach(body_part)

    # Add PDF attachments
    for pdf_path in pdf_files:
        try:
            print(f"Attempting to read PDF: {pdf_path}")
            with open(pdf_path, 'rb') as f:
                pdf_data = f.read()

            print(f"PDF file size: {len(pdf_data)} bytes")
            if len(pdf_data) == 0:
                print(f"Warning: PDF file {pdf_path} is empty!")
                continue

            # Create attachment with proper encoding
            attachment = MIMEApplication(pdf_data, _subtype='pdf')
            filename = pdf_path.split('/')[-1]

            # Set headers properly
            attachment.add_header('Content-Disposition', 'attachment', filename=filename)
            attachment.add_header('Content-Type', 'application/pdf')
            attachment.add_header('Content-Transfer-Encoding', 'base64')

            msg.attach(attachment)
            print(f"Successfully attached: {filename} ({len(pdf_data)} bytes)")
        except IOError as e:
            print(f"Error reading file {pdf_path}: {e}")
            continue

    # Send raw email
    try:
        response = ses_client.send_raw_email(
            Source=msg['From'],
            Destinations=[recipient],
            RawMessage={'Data': msg.as_string()}
        )
        print("Email sent! Message ID:", response['MessageId'])
    except Exception as e:
        print("Error sending email:", e)
        raise e

def lambda_handler(event, context):
    s3 = boto3.client('s3')

    # Get email info from event
    mail = event['Records'][0]['ses']['mail']
    message_id = mail['messageId']
    sender = mail['commonHeaders']['from'][0]
    print("sender: ",sender)
    subject = mail['commonHeaders']['subject']

    # Check if this is a new customer order email
    if "[Teach with Kellogg]" not in subject:
        print(f"📧 Skipping email - not a new customer order. Subject: {subject}")
        return {'statusCode': 200, 'body': 'Email skipped - not a new customer order'}

    # Extract order number from subject
    order_number = extract_order_number(subject)
    print(f"📧 Order number: {order_number}")

    # Read full email from S3
    try:
        # List objects to find the email file
        objects = s3.list_objects_v2(Bucket=os.environ['EMAIL_INBOX_BUCKET'])

        for obj in objects.get('Contents', []):
            if message_id in obj['Key']:
                # Read the email file
                response = s3.get_object(
                    Bucket=os.environ['EMAIL_INBOX_BUCKET'],
                    Key=obj['Key']
                )

                email_content = response['Body'].read().decode('utf-8')

                # Parse email content
                email_msg = message_from_string(email_content)


                # Extract email body text properly
                body = ""
                if email_msg.is_multipart():
                    # Handle multipart emails
                    for part in email_msg.walk():
                        content_type = part.get_content_type()
                        if content_type in ['text/plain', 'text/html']:
                            payload = part.get_payload(decode=True)
                            if payload:
                                body += payload.decode('utf-8', errors='ignore') + "\n"
                else:
                    # Handle simple emails
                    payload = email_msg.get_payload(decode=True)
                    if payload:
                        body = payload.decode('utf-8', errors='ignore')
                    else:
                        body = email_msg.get_payload()



                # Send email notification with the email content

                # Process the email body for table data

                # Extract email addresses from the body
                email_addresses = extract_email_addresses(body)

                table_info = extract_table_info(body)
                if table_info:
                    # For each product in the table, create an instructor account
                    for product, quantity, price in table_info:
                        time.sleep(2)
                        print(f"📧 product name: {product}")
                        fake_email = generate_random_fake_code_email()
                        password = generate_random_password()
                        student_session_limit = int(quantity) if quantity.isdigit() else 0
                        created_session_limit = 1  # This is fixed in your example

                        ### Demo fake email and password:

                        fake_email_1 = generate_random_fake_code_email()
                        password_1 = generate_random_password()


                        # Create the instructor account
                        result = create_instructor_account(
                            first_name=product,
                            last_name="Name",
                            email=fake_email,
                            password=password,
                            student_session_limit=student_session_limit+5,
                            created_session_limit=created_session_limit,
                            is_trial_instructor=False
                        )

                        ## This is for demo account
                        result1 = create_instructor_account(
                            first_name=product,
                            last_name="Name",
                            email=fake_email_1,
                            password=password_1,
                            student_session_limit=3,
                            created_session_limit=10,
                            is_trial_instructor=True
                        )

                        # Send email notification with account details
                        if result:
                            email_body = f"""Dear Instructor,

Thank you so much for bringing Divergent Associations into your class! We're truly excited that you're giving your students the chance to explore what it means to think and create alongside AI.

CLASS SESSION ACCOUNT

Username: {fake_email}
Password: {password}
Login URL: {base_url}/instructor/login/{fake_email}
Student Session Limit: {student_session_limit+5}
Created Session Limit: {created_session_limit}

DEMO SESSION ACCOUNT

Username: {fake_email_1}
Password: {password_1}
Login URL: {base_url}/instructor/login/{fake_email_1}
Student Session Limit: 3
Created Session Limit: 10

INSTRUCTOR PACKET

1. Instructor Guide (for you only: attached)
2. Student Guide (to share with your class: attached)
3. Sample Slide (for you only: attached)
4. Instructor Video (for you only: https://drive.google.com/file/d/1h9rdeksldEZE7f13efw712NHpwsuSB5S/view)


We hope your students enjoy the experience as much as we've enjoyed creating it. If you ever need a hand—or just want to share how things went—we'd love to hear from you! Please contact your local administrator for support.

Wishing you and your students a fun and insightful journey with Divergent Associations!

Warm regards,
Prof. Dawei "David" Wang
Creator of Divergent Associations
On Behalf of Prof. Brian Uzzi, Prof. Haipeng Shen and Jerry Chai"""

                            # Determine recipient email - use first email found in body, or sender as fallback
                            recipient_email = email_addresses[0] if email_addresses else sender
                            print(f"📧 Sending email to: {recipient_email}")

                            # Create email subject with order number
                            email_subject = f"DA Instructor Account Created - Order #{order_number}" if order_number else "DA Instructor Account Created"

                            send_email_notification(email_subject, email_body, recipient_email)
                else:
                    print("No table data found in email.")

                break

    except Exception as e:
        print(f"❌ Error reading email: {e}")

    return {'statusCode': 200}
