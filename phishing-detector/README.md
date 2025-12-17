# 🛡️ Advanced Phishing Detection Tool

**Created by Kri Neupane**

A sophisticated Python-based cybersecurity tool that uses machine learning techniques and pattern recognition to detect phishing attempts in emails. This tool analyzes email content, URLs, sender patterns, and structural indicators to provide comprehensive threat assessment.

## ✨ Features

- **🔍 Content Analysis**: Scans for suspicious keywords and phrases commonly used in phishing attacks
- **🔗 URL Inspection**: Analyzes embedded links for malicious indicators and suspicious domains
- **📧 Sender Verification**: Evaluates sender email patterns for authenticity
- **⚡ Real-time Scoring**: Provides dynamic risk scoring from 0-100
- **📊 Visual Reports**: Generates detailed, color-coded security reports
- **🎯 Risk Levels**: Categorizes threats as LOW, MEDIUM, HIGH, or CRITICAL
- **💡 Actionable Recommendations**: Provides specific security guidance based on analysis

## 🚀 Quick Start

### Installation

```bash
# Clone the repository
git clone https://github.com/KriNeupane/phishing-detector.git
cd phishing-detector

# Install dependencies
pip install -r requirements.txt
```

### Usage

#### Command Line Interface

```bash
# Analyze email content directly
python phishing_detector.py --email "Your email content here" --sender "sender@example.com" --subject "Email Subject"

# Analyze email from file
python phishing_detector.py --file email.txt

# Save report to file
python phishing_detector.py --email "Content" --output report.txt
```

#### Interactive Mode

```bash
python phishing_detector.py
```

Then follow the prompts to enter email content.

## 🔬 How It Works

### Detection Algorithms

1. **Keyword Analysis**: Scans for 20+ suspicious phrases like "urgent", "verify account", "click here"
2. **URL Inspection**: 
   - Detects URL shorteners (bit.ly, tinyurl, etc.)
   - Identifies IP addresses masquerading as domains
   - Analyzes domain structure and patterns
3. **Sender Analysis**: Checks for suspicious email patterns and structures
4. **Content Structure**: Analyzes capitalization, urgency indicators, and formatting

### Risk Scoring System

- **0-39**: LOW Risk - Email appears legitimate
- **40-69**: MEDIUM Risk - Exercise caution
- **70-99**: HIGH Risk - Likely phishing attempt
- **100+**: CRITICAL Risk - Definite threat

## 📈 Example Output

```
============================================================
🛡️  PHISHING DETECTION ANALYSIS REPORT
============================================================
Timestamp: 2024-09-18T15:30:45
Sender: urgent-security@fake-bank.com
Subject: URGENT: Verify Your Account Now!

🎯 RISK ASSESSMENT:
   Risk Level: HIGH
   Risk Score: 85/100

⚠️  SECURITY INDICATORS:
   • [HIGH] Suspicious Keywords
     Found keywords: urgent, verify, click here, expires
   • [MEDIUM] Suspicious Sender
     Suspicious sender pattern: urgent-security@fake-bank.com
   • [HIGH] Urgency Manipulation
     Email creates false sense of urgency

🔗 URL ANALYSIS:
   URL: http://bit.ly/fake-bank-login
   Risk Score: 80/100
   Indicators: URL shortener detected, Suspicious domain structure

💡 SECURITY RECOMMENDATIONS:
   1. Exercise extreme caution
   2. Verify sender through alternative communication
   3. Do not click any links or download attachments
   4. Consider reporting to security team
============================================================
```

## 🛠️ Technical Implementation

### Architecture

- **Pattern Recognition**: Uses regex patterns to identify suspicious content
- **Domain Analysis**: Implements URL parsing and domain reputation checking
- **Risk Calculation**: Multi-factor scoring algorithm
- **Report Generation**: Formatted output with color coding and recommendations

### Key Components

- `PhishingDetector`: Main analysis engine
- `analyze_email()`: Core email analysis function
- `_analyze_single_url()`: URL threat assessment
- `generate_report()`: Formatted report creation

## 🎓 Educational Value

This project demonstrates:
- **Cybersecurity Principles**: Threat detection and analysis
- **Python Programming**: Advanced string processing, regex, and data structures
- **Security Research**: Understanding phishing attack vectors
- **User Experience**: Creating actionable security tools

## 🔒 Security Applications

Perfect for:
- **Security Training**: Educational demonstrations of phishing detection
- **Corporate Security**: Internal email scanning (with proper integration)
- **Research**: Analysis of phishing campaign patterns
- **Personal Use**: Verifying suspicious emails

## 🤝 Contributing

Contributions welcome! Areas for enhancement:
- Machine learning model integration
- Database of known phishing domains
- Email header analysis
- Integration with threat intelligence feeds

## 📄 License

MIT License - See LICENSE file for details

## 👨‍💻 About the Author

**Kri Neupane** - Cybersecurity enthusiast and Technology Consulting Analyst with experience at Accenture and CodePath.org. Passionate about building tools that make the digital world safer.

- 🎓 Studying at University of Texas at Dallas
- 🏆 CodePath Tech Fellow & Leadership Certificate recipient
- 🛡️ Cybersecurity Honors graduate
- 💼 Experience at Fortune 500 companies

---

*This tool is for educational and legitimate security purposes only. Always follow responsible disclosure practices.*
