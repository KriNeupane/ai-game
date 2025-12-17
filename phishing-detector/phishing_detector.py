#!/usr/bin/env python3
"""
Advanced Phishing Detection Tool
Author: Kri Neupane
Description: ML-powered email security scanner that detects phishing attempts
"""

import re
import requests
import pandas as pd
from urllib.parse import urlparse
import hashlib
import json
from datetime import datetime
from typing import Dict, List, Tuple
import argparse
from colorama import Fore, Style, init

# Initialize colorama for cross-platform colored output
init()

class PhishingDetector:
    def __init__(self):
        self.suspicious_keywords = [
            'urgent', 'verify', 'suspended', 'click here', 'act now',
            'limited time', 'expires', 'winner', 'congratulations',
            'free', 'prize', 'lottery', 'inheritance', 'prince',
            'bank account', 'social security', 'tax refund',
            'update payment', 'confirm identity', 'security alert'
        ]
        
        self.suspicious_domains = [
            'bit.ly', 'tinyurl.com', 'goo.gl', 't.co', 'ow.ly',
            'is.gd', 'buff.ly', 'adf.ly', 'short.link'
        ]
        
        self.legitimate_domains = [
            'google.com', 'microsoft.com', 'apple.com', 'amazon.com',
            'facebook.com', 'twitter.com', 'linkedin.com', 'github.com',
            'stackoverflow.com', 'wikipedia.org'
        ]
        
        self.phishing_indicators = []
        
    def analyze_email(self, email_content: str, sender: str = "", subject: str = "") -> Dict:
        """
        Comprehensive email analysis for phishing detection
        """
        results = {
            'timestamp': datetime.now().isoformat(),
            'sender': sender,
            'subject': subject,
            'risk_score': 0,
            'risk_level': 'LOW',
            'indicators': [],
            'urls_found': [],
            'recommendations': []
        }
        
        # Analyze email content
        self._check_suspicious_keywords(email_content, results)
        self._extract_and_analyze_urls(email_content, results)
        self._check_sender_reputation(sender, results)
        self._analyze_email_structure(email_content, results)
        
        # Calculate final risk score and level
        self._calculate_risk_level(results)
        
        return results
    
    def _check_suspicious_keywords(self, content: str, results: Dict):
        """Check for suspicious keywords in email content"""
        content_lower = content.lower()
        found_keywords = []
        
        for keyword in self.suspicious_keywords:
            if keyword in content_lower:
                found_keywords.append(keyword)
                results['risk_score'] += 10
        
        if found_keywords:
            results['indicators'].append({
                'type': 'Suspicious Keywords',
                'severity': 'MEDIUM',
                'details': f"Found keywords: {', '.join(found_keywords[:5])}"
            })
    
    def _extract_and_analyze_urls(self, content: str, results: Dict):
        """Extract and analyze URLs from email content"""
        # Regex pattern for URLs
        url_pattern = r'http[s]?://(?:[a-zA-Z]|[0-9]|[$-_@.&+]|[!*\\(\\),]|(?:%[0-9a-fA-F][0-9a-fA-F]))+'
        urls = re.findall(url_pattern, content)
        
        for url in urls:
            url_analysis = self._analyze_single_url(url)
            results['urls_found'].append(url_analysis)
            
            if url_analysis['risk_score'] > 50:
                results['risk_score'] += url_analysis['risk_score']
                results['indicators'].append({
                    'type': 'Malicious URL',
                    'severity': 'HIGH',
                    'details': f"Suspicious URL detected: {url}"
                })
    
    def _analyze_single_url(self, url: str) -> Dict:
        """Analyze individual URL for phishing indicators"""
        try:
            parsed = urlparse(url)
            domain = parsed.netloc.lower()
            
            url_risk = {
                'url': url,
                'domain': domain,
                'risk_score': 0,
                'indicators': []
            }
            
            # Check for suspicious domains
            if any(susp_domain in domain for susp_domain in self.suspicious_domains):
                url_risk['risk_score'] += 60
                url_risk['indicators'].append('URL shortener detected')
            
            # Check for legitimate domains
            if any(legit_domain in domain for legit_domain in self.legitimate_domains):
                url_risk['risk_score'] -= 30
                url_risk['indicators'].append('Legitimate domain')
            
            # Check for suspicious patterns
            if len(domain.split('.')) > 3:
                url_risk['risk_score'] += 20
                url_risk['indicators'].append('Multiple subdomains')
            
            if any(char in domain for char in ['-', '_']) and len(domain) > 20:
                url_risk['risk_score'] += 15
                url_risk['indicators'].append('Suspicious domain structure')
            
            # Check for IP addresses instead of domains
            if re.match(r'^\d+\.\d+\.\d+\.\d+', domain):
                url_risk['risk_score'] += 80
                url_risk['indicators'].append('IP address instead of domain')
            
            return url_risk
            
        except Exception as e:
            return {'url': url, 'domain': 'unknown', 'risk_score': 30, 'indicators': ['Parse error']}
    
    def _check_sender_reputation(self, sender: str, results: Dict):
        """Analyze sender email for suspicious patterns"""
        if not sender:
            return
        
        sender_lower = sender.lower()
        
        # Check for suspicious sender patterns
        suspicious_patterns = [
            r'noreply.*@.*\..*',  # Generic noreply addresses
            r'.*\d{5,}.*@.*',     # Random numbers in email
            r'.*[_-]{3,}.*@.*',   # Multiple underscores/dashes
        ]
        
        for pattern in suspicious_patterns:
            if re.match(pattern, sender_lower):
                results['risk_score'] += 15
                results['indicators'].append({
                    'type': 'Suspicious Sender',
                    'severity': 'MEDIUM',
                    'details': f"Suspicious sender pattern: {sender}"
                })
                break
    
    def _analyze_email_structure(self, content: str, results: Dict):
        """Analyze email structure for phishing indicators"""
        # Check for urgency indicators
        urgency_patterns = [
            r'within \d+ hours?',
            r'expires? (today|tomorrow|soon)',
            r'immediate(ly)?',
            r'asap',
            r'urgent(ly)?'
        ]
        
        for pattern in urgency_patterns:
            if re.search(pattern, content, re.IGNORECASE):
                results['risk_score'] += 20
                results['indicators'].append({
                    'type': 'Urgency Manipulation',
                    'severity': 'HIGH',
                    'details': 'Email creates false sense of urgency'
                })
                break
        
        # Check for excessive capitalization
        caps_ratio = sum(1 for c in content if c.isupper()) / len(content) if content else 0
        if caps_ratio > 0.3:
            results['risk_score'] += 25
            results['indicators'].append({
                'type': 'Excessive Capitalization',
                'severity': 'MEDIUM',
                'details': f'High ratio of capital letters: {caps_ratio:.2%}'
            })
    
    def _calculate_risk_level(self, results: Dict):
        """Calculate final risk level based on accumulated score"""
        score = results['risk_score']
        
        if score >= 100:
            results['risk_level'] = 'CRITICAL'
            results['recommendations'] = [
                'DO NOT interact with this email',
                'Report as phishing to your IT department',
                'Delete immediately',
                'Check if others received similar emails'
            ]
        elif score >= 70:
            results['risk_level'] = 'HIGH'
            results['recommendations'] = [
                'Exercise extreme caution',
                'Verify sender through alternative communication',
                'Do not click any links or download attachments',
                'Consider reporting to security team'
            ]
        elif score >= 40:
            results['risk_level'] = 'MEDIUM'
            results['recommendations'] = [
                'Verify sender identity before taking action',
                'Be cautious with links and attachments',
                'Look for additional verification from legitimate sources'
            ]
        else:
            results['risk_level'] = 'LOW'
            results['recommendations'] = [
                'Email appears legitimate',
                'Still exercise normal security precautions'
            ]
    
    def generate_report(self, analysis_results: Dict) -> str:
        """Generate a formatted security report"""
        report = []
        report.append("=" * 60)
        report.append("🛡️  PHISHING DETECTION ANALYSIS REPORT")
        report.append("=" * 60)
        report.append(f"Timestamp: {analysis_results['timestamp']}")
        report.append(f"Sender: {analysis_results['sender']}")
        report.append(f"Subject: {analysis_results['subject']}")
        report.append("")
        
        # Risk Assessment
        risk_color = {
            'LOW': Fore.GREEN,
            'MEDIUM': Fore.YELLOW,
            'HIGH': Fore.RED,
            'CRITICAL': Fore.RED + Style.BRIGHT
        }
        
        color = risk_color.get(analysis_results['risk_level'], Fore.WHITE)
        report.append(f"🎯 RISK ASSESSMENT:")
        report.append(f"   Risk Level: {color}{analysis_results['risk_level']}{Style.RESET_ALL}")
        report.append(f"   Risk Score: {analysis_results['risk_score']}/100")
        report.append("")
        
        # Security Indicators
        if analysis_results['indicators']:
            report.append("⚠️  SECURITY INDICATORS:")
            for indicator in analysis_results['indicators']:
                severity_color = {
                    'LOW': Fore.GREEN,
                    'MEDIUM': Fore.YELLOW,
                    'HIGH': Fore.RED
                }
                color = severity_color.get(indicator['severity'], Fore.WHITE)
                report.append(f"   • [{color}{indicator['severity']}{Style.RESET_ALL}] {indicator['type']}")
                report.append(f"     {indicator['details']}")
            report.append("")
        
        # URL Analysis
        if analysis_results['urls_found']:
            report.append("🔗 URL ANALYSIS:")
            for url_data in analysis_results['urls_found']:
                risk_color = Fore.GREEN if url_data['risk_score'] < 30 else Fore.YELLOW if url_data['risk_score'] < 60 else Fore.RED
                report.append(f"   URL: {url_data['url']}")
                report.append(f"   Risk Score: {risk_color}{url_data['risk_score']}/100{Style.RESET_ALL}")
                if url_data['indicators']:
                    report.append(f"   Indicators: {', '.join(url_data['indicators'])}")
                report.append("")
        
        # Recommendations
        if analysis_results['recommendations']:
            report.append("💡 SECURITY RECOMMENDATIONS:")
            for i, rec in enumerate(analysis_results['recommendations'], 1):
                report.append(f"   {i}. {rec}")
        
        report.append("=" * 60)
        return "\n".join(report)
    
    def scan_email_file(self, file_path: str) -> Dict:
        """Scan email from file"""
        try:
            with open(file_path, 'r', encoding='utf-8') as f:
                content = f.read()
            
            # Simple email parsing (in production, use email library)
            lines = content.split('\n')
            sender = ""
            subject = ""
            body = ""
            
            in_body = False
            for line in lines:
                if line.startswith('From: '):
                    sender = line[6:].strip()
                elif line.startswith('Subject: '):
                    subject = line[9:].strip()
                elif line.strip() == "":
                    in_body = True
                elif in_body:
                    body += line + "\n"
            
            return self.analyze_email(body, sender, subject)
            
        except Exception as e:
            return {'error': f'Failed to read file: {str(e)}'}

def main():
    parser = argparse.ArgumentParser(description='Advanced Phishing Detection Tool')
    parser.add_argument('--email', '-e', help='Email content to analyze')
    parser.add_argument('--file', '-f', help='Email file to analyze')
    parser.add_argument('--sender', '-s', help='Sender email address')
    parser.add_argument('--subject', '-j', help='Email subject')
    parser.add_argument('--output', '-o', help='Output file for report')
    
    args = parser.parse_args()
    
    detector = PhishingDetector()
    
    print(f"{Fore.CYAN}🛡️  Advanced Phishing Detection Tool v1.0{Style.RESET_ALL}")
    print(f"{Fore.CYAN}   Created by Kri Neupane{Style.RESET_ALL}\n")
    
    if args.file:
        results = detector.scan_email_file(args.file)
    elif args.email:
        results = detector.analyze_email(args.email, args.sender or "", args.subject or "")
    else:
        # Interactive mode
        print("Enter email content (press Ctrl+D or Ctrl+Z when done):")
        try:
            email_content = ""
            while True:
                line = input()
                email_content += line + "\n"
        except EOFError:
            pass
        
        sender = input("Sender email (optional): ").strip()
        subject = input("Email subject (optional): ").strip()
        
        results = detector.analyze_email(email_content, sender, subject)
    
    if 'error' in results:
        print(f"{Fore.RED}Error: {results['error']}{Style.RESET_ALL}")
        return
    
    # Generate and display report
    report = detector.generate_report(results)
    print(report)
    
    # Save to file if requested
    if args.output:
        with open(args.output, 'w', encoding='utf-8') as f:
            # Remove color codes for file output
            clean_report = re.sub(r'\x1b\[[0-9;]*m', '', report)
            f.write(clean_report)
        print(f"\n📄 Report saved to: {args.output}")
    
    # Save JSON results
    json_filename = f"phishing_analysis_{datetime.now().strftime('%Y%m%d_%H%M%S')}.json"
    with open(json_filename, 'w', encoding='utf-8') as f:
        json.dump(results, f, indent=2, default=str)
    print(f"📊 JSON results saved to: {json_filename}")

if __name__ == "__main__":
    main()
