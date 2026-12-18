# Lesson 1: How Email Travels & Why Anyone Can Fake It

> **Big Idea in 1 Line:** Email is like sending a paper letter. By default, **nobody checks your ID** when you send it!

---

## Step 1: How One Email Travels (Simple Story)

Suppose **Nilay** sends an email from his phone to **Rahul**.

1. **Your Phone App (`MUA`)**
   - You open Gmail or Outlook, type `"Hi Rahul"`, and press **Send**.
   - **Interview word:** Your email app is called **MUA** (*Mail User Agent*).

2. **Your Post Office (`MTA`)**
   - Your phone does not walk to Rahul's house. It gives the letter to your company's mail server (using **Port 587**).
   - **Interview word:** A mail server is called **MTA** (*Mail Transfer Agent*). It works just like a post office.

3. **The Public Phonebook (`DNS` & `MX`)**
   - Your Post Office asks the internet phonebook (**DNS**): *"Hey, where is Rahul's post office?"*
   - The phonebook gives back the **MX record** (*Mail Exchanger*) — that is just the address of Rahul's mail server.

4. **Handing Over the Letter (`SMTP` on Port 25)**
   - Your Post Office connects to Rahul's Post Office on **Port 25** and speaks a simple text language called **SMTP**.
   - Rahul's Post Office puts the email in Rahul's Inbox!

```text
[Your Phone (MUA)]
       |
       | (Port 587)
       v
[Your Post Office (MTA)]  ---> asks ---> [Phonebook (DNS)]
       |                                 "Where is Rahul's mail?"
       |                                 Reply: "MX = mail.rahul.com"
       | (Port 25 - SMTP)
       v
[Rahul's Post Office (MTA)]
       |
       v
[Rahul's Inbox]
```

*(Why doesn't your phone connect straight to Port 25? Because home Wi-Fi/ISPs block Port 25 to stop spam! Your phone always uses Port 587/465 with your password first.)*

---

## Step 2: The Secret Reason Hackers Can Fake Emails

Every email has **TWO** "From" addresses—just like a real courier:

1. **Outer Envelope (`Return-Path` / `MAIL FROM`)**
   - Written on the **outside** of the cover.
   - Only mail servers read this. If the email fails, the bounce error goes here.
   - **Interview word:** `RFC 5321.MailFrom` (or `Return-Path`). *(RFC just means "official internet rulebook" made by an engineering group called IETF.)*

2. **Inner Letter (`From:`)**
   - Written **inside** the letter at the top of the page.
   - **This is what Rahul sees on his phone screen!**
   - **Interview word:** `RFC 5322.From` (visible `From:` header).

### Look at what a hacker sends:

```text
OUTSIDE ENVELOPE (Hidden from Rahul):
  MAIL FROM: <hacker@evil.ru>

INSIDE LETTER (Shown to Rahul on screen!):
  From: "HDFC Bank" <support@hdfcbank.com>
  Subject: Your account is blocked! Click here.
```

**Why does this work?**
Because normal SMTP has **two big bugs**:
1. It never asks for an ID card.
2. It never checks if the **outside envelope** matches the **inside `From:`**!

So without **SPF, DKIM, and DMARC** (next lessons), Rahul's phone happily shows **"HDFC Bank"**!

---

## Watch / Search on YouTube
- `"How Email Works Simply Explained"`
- `"Email Spoofing Envelope From vs Header From"`

## Quick Check (Tap to Reveal Answer)

A hacker puts `hacker@evil.com` on the **outer envelope**, and `support@sbi.co.in` on the **inner `From:`**. If there is NO email security turned on, what will the victim see in their inbox?

<details>
<summary>Reveal Answer</summary>

The victim sees **`support@sbi.co.in`** in their inbox! Because inbox apps only show the **inner `From:`** (`RFC 5322.From`), and basic SMTP never checks if the outer envelope and inner `From:` match.

</details>
