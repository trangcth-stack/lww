/**
 * Terms of Use — Health App Template (Sức khỏe)
 * Source: TERM OF USE - TEMPLATE APP SỨC KHỎE.pdf
 * FULL VERBATIM CONTENT — includes Scope of App Functionality + Health Disclaimer
 */

import type { DocSection } from './pp-general'

export const TOS_HEALTH_SECTIONS: DocSection[] = [
  { id: 'title', heading: 'TERM OF USE', level: 'document_title', content: [] },
  // ── I. INTRODUCTION (health-specific intro) ──
  { id: 'section-1', heading: 'I. INTRODUCTION', level: 'section', content: [
    'These Terms of Use (collectively, the "Term") together with all the documents referred to in it constitute a legally binding agreement made between you as a natural person ("you", "your" or "user") and {{STORE_NAME}} ("we," "us" or "our"), concerning your access to and use of the {{APP_NAME}} (also - app, software), and the content available via the app, the computer files stored on our servers, and all related services, and features, tools. This app is focused on general wellness and lifestyle tracking, not intended for medical or clinical use.',
    'All the documents that relate to the app are hereby expressly incorporated herein by reference.',
    'Please read this Term carefully before using the app.',
    'It is important that you read and understand this Term as by using the app you indicate that you have read, understood, agreed, and accepted the Term. By using the app, you agree to abide by this Term.',
    'If you do not agree with (do not accept) this Term, or if you do not agree at least with one of the provisions of this Term, you are not authorized to, and you may not access and/or use the app and you must promptly discontinue accessing and/or using the app.',
  ]},
  // ── II. SCOPE OF APP FUNCTIONALITY (health-unique) ──
  { id: 'section-2', heading: 'II. SCOPE OF APP FUNCTIONALITY', level: 'section', content: [
    'The App is designed and intended for general wellness and informational purposes only. It is intended to:',
    '- Assist users in tracking general fitness metrics, lifestyle habits, or wellbeing indicators based on self-reported or device-synced data.',
    '- Provide non-medical, general wellness suggestions based on the data you provide or sync.',
    '- Any third-party device data displayed through the App is the sole responsibility of the user and the device provider.',
    'The App is NOT a medical device and does NOT provide medical advice, diagnosis, or treatment. It is not a substitute for consulting with a qualified healthcare professional.',
  ]},
  // ── III. HEALTH AND WELLNESS DISCLAIMER (health-unique) ──
  { id: 'section-3', heading: 'III. HEALTH AND WELLNESS DISCLAIMER', level: 'section', content: [
    'Any health or wellness-related information, data, or suggestions provided by the App are for informational and general wellness purposes only.',
    '- This information is NOT intended to diagnose, treat, cure, or prevent any disease or condition.',
    '- You should ALWAYS consult with a qualified healthcare professional for any health concerns, medical conditions, diagnosis, or treatment.',
    '- Do NOT disregard professional medical advice or delay seeking it because of something you have read or data you have seen on the App.',
    '- Data displayed in the App may be based on estimates, algorithms, or data collected via third-party devices (e.g., wearable devices) and may not be 100% accurate or reliable.',
  ]},
  // ── IV-XVIII: same as general TOS but renumbered ──
  { id: 'section-4', heading: 'IV. CHANGES TO THIS AGREEMENT', level: 'section', content: ['We reserve the right, at our sole discretion, to make changes or modifications to this Term at any time and for any reason. We will keep you informed about any changes by updating this Term and you waive any right to receive specific notice of each such change. It is your responsibility to periodically review this Term to stay informed of updates. You will be subject to, and will be deemed to be aware of and to have accepted, the changes in any revised Term by your continued use of the app after the date such revised Term is posted.'] },
  { id: 'section-5', heading: 'V. RESTRICTIONS ON WHO CAN USE THE APP', level: 'section', content: [
    'To access and use the App, you must be at least eighteen (18) years of age or older. If you are a minor in your jurisdiction (generally under 18), you may only use the App with the permission and direct supervision of your parent or legal guardian.',
    'If you are between thirteen (13) and seventeen (17) years of age, you must have your parent or guardian review and agree to these Terms on your behalf before using the App.',
    'Parents and guardians are solely responsible for the direct supervision of any access and use of the App by minors under their care.',
    'By using the App, you affirm that you meet the age requirements and are fully able and competent to enter into the terms, conditions, obligations, affirmations, representations, and warranties set forth in these Terms.',
  ]},
  { id: 'section-6', heading: 'VI. GENERAL TERMS', level: 'section', content: ['The app is developed for general information purposes and is intended only for your personal non-commercial use. You agree not to use the app for any illegal, inappropriate or unauthorized purpose or activity.'] },
  { id: 'section-7', heading: 'VII. PRIVACY POLICY', level: 'section', content: ['Your privacy is very important to us. Accordingly, we have developed the Privacy Policy in order for you to understand how we process, use and store information including personal data. Access to and(/or) using the app are subject to the Privacy Policy. By accessing and(/or) using the app, you are deemed to have accepted the Privacy Policy. We reserve the right to amend the Privacy Policy from time to time. If you disagree with any part of the Privacy Policy, you must immediately stop accessing and(/or) using the app. Please read our Privacy Policy carefully.'] },
  { id: 'section-8', heading: 'VIII. END USER LICENSE AGREEMENT', level: 'section', content: [
    'All intellectual property rights in the App, including but not limited to copyrights, trademarks, trade secrets, and patents, as well as the App\'s source code, design, user interface, content, and all derivative works (collectively, "Intellectual Property"), are owned by {{STORE_NAME}} or its licensors.',
    'We grant you a limited, non-exclusive, non-transferable, non-sublicensable, revocable license to access and use the App for your personal, non-commercial purposes strictly in accordance with these Terms.',
    'You agree not to:',
    '- Sell, distribute, or commercially exploit any content from the App.',
    '- Copy, reproduce, modify, create derivative works of, publicly display, publicly perform, republish, download, store, or transmit any of the material on our App.',
    '- Reverse engineer, decompile, or disassemble the App or attempt to derive the source code.',
    '- Use any illustrations, photographs, video or audio sequences, or any graphics separately from the accompanying text.',
    '- Delete or alter any copyright, trademark, or other proprietary rights notices from copies of materials from the App.',
    'Any use of the App not expressly permitted by these Terms is a breach of these Terms and may violate copyright, trademark, and other laws.',
  ]},
  { id: 'section-9', heading: 'IX. PROHIBITED BEHAVIOUR', level: 'section', content: [
    'You agree not to use the App in any manner that:',
    '- Is unlawful, illegal, or unauthorized.',
    '- Is defamatory, obscene, indecent, abusive, offensive, harassing, violent, hateful, inflammatory, or otherwise objectionable.',
    '- Infringes any patent, trademark, trade secret, copyright, or other intellectual property or other rights of any other person.',
    '- Violates the legal rights (including the rights of publicity and privacy) of others.',
    '- Promotes any illegal activity, or advocates, promotes, or assists any unlawful act.',
    '- Causes annoyance, inconvenience, or needless anxiety.',
    '- Involves commercial activities or sales without our prior written consent.',
    '- Gives the impression that they emanate from or are endorsed by us if this is not the case.',
    '- Interferes with or disrupts the integrity or performance of the App.',
    '- Attempts to gain unauthorized access to the App or its related systems or networks.',
    '- Introduces viruses, Trojan horses, worms, logic bombs, or other material that is malicious or technologically harmful.',
    '- Attacks the App via a denial-of-service attack or a distributed denial-of-service attack.',
    'We reserve the right to take appropriate legal action against any unauthorized use of our Intellectual Property Rights or any prohibited conduct.',
    'All disputes arising from the usage of the app, shall be governed by and construed in accordance with the laws of Singapore, and shall be submitted to the sole jurisdiction of the Singapore International Arbitration Centre.',
  ]},
  { id: 'section-10', heading: 'X. GENERAL DISCLAIMER', level: 'section', content: [
    'The App is provided on an "as is" and "as available" basis, without any warranties of any kind, either express or implied.',
    '- We do not guarantee the accuracy, reliability, completeness, or timeliness of any content or data provided through the App.',
    '- We disclaim all warranties, whether express or implied, including but not limited to implied warranties of merchantability, fitness for a particular purpose, title, and non-infringement.',
    '- We are not responsible for any errors or omissions, or for any results obtained from the use of the App.',
    '- Your reliance on any information obtained through the App is solely at your own risk.',
  ]},
  { id: 'section-11', heading: 'XI. AVAILABILITY OF THE APP, SECURITY AND ACCURACY', level: 'section', content: [
    'Access to the App requires a compatible device and internet access. We do not guarantee that the App will be compatible with all devices or software.',
    'We do not warrant that the App will be uninterrupted, timely, secure, or error-free.',
    'We may update the content on the App from time to time, but its content is not necessarily complete or up-to-date.',
    'You are responsible for ensuring that any information you provide to us through the App is accurate, complete, and current.',
  ]},
  { id: 'section-12', heading: 'XII. SUBSCRIPTIONS AND PAYMENTS', level: 'section', content: [
    'Access to certain features or content within the App may require a paid subscription. Pricing, subscription options, and terms are detailed on the App\'s listing page on {{PLATFORM}} and within the App itself.',
    'If you subscribe, you agree to pay the applicable subscription fees. Subscriptions typically auto-renew unless canceled in accordance with the terms presented at the time of subscription or within your app store account settings. You are responsible for managing your subscriptions and preventing unwanted renewals.',
    'We reserve the right to change our subscription plans, features, or pricing at any time upon reasonable notice.',
  ]},
  { id: 'section-13', heading: 'XIII. THIRD PARTY APP AND RESOURCES', level: 'section', content: [
    'The app may link you to other sites on the Internet and contracted third parties to provide you certain services. We have no control over and accept no responsibility for the content of any app or mobile application to which a link from the app exists.',
    'You acknowledge sole responsibility for and assume all risk arising from your use of any third-party websites or resources.',
  ]},
  // ── XIV. LIMITATION OF LIABILITY (health-specific wording) ──
  { id: 'section-14', heading: 'XIV. LIMITATION OF LIABILITY', level: 'section', content: [
    'IN NO EVENT SHALL WE BE LIABLE FOR DAMAGES OF ANY TYPE, WHETHER DIRECT OR INDIRECT, ARISING OUT OF OR IN ANY WAY RELATED TO THE APP AND SERVICES PROVIDED BY THE APP. WE ARE NOT LIABLE FOR ANY HEALTH CONSEQUENCES BASED ON WELLNESS DATA INTERPRETATIONS BY USERS. WE SHALL NOT BE LIABLE UNDER ANY CIRCUMSTANCES FOR ANY SPECIAL, CONSEQUENTIAL, INCIDENTAL, EXEMPLARY OR PUNITIVE DAMAGES, OR LOSS OF PROFIT OR REVENUES, EVEN IF WE HAVE BEEN SPECIFICALLY ADVISED OF THE POSSIBILITY OF SUCH DAMAGES. WE SHALL NOT BE LIABLE UNDER ANY CIRCUMSTANCES FOR DAMAGES ARISING OUT OF OR IN ANY WAY RELATED TO PRODUCTS, SERVICES AND/OR INFORMATION OFFERED OR PROVIDED BY ANY THIRD-PARTIES AND ACCESSED THROUGH THE APP OR BY ANY OTHER MEANS. YOU ALSO SPECIFICALLY ACKNOWLEDGE THAT WE ARE NOT LIABLE FOR COSTS OR DAMAGES ARISING OUT OF PRIVATE OR GOVERNMENTAL LEGAL ACTIONS RELATED TO YOUR USE OF THE APP AND ITS SERVICES IN ANY COUNTRY.',
  ]},
  { id: 'section-15', heading: 'XV. USER ACCOUNT MANAGEMENT AND DELETION', level: 'section', content: [
    'If the App allows you to create a user account, you are responsible for maintaining the confidentiality of your account credentials and for all activities that occur under your account. You agree to notify us immediately of any unauthorized access to or use of your account.',
    'You may request deletion of your account and associated data at any time by contacting us through the methods provided in the "Contact Information" section or through any account management features available within the App.',
  ]},
  { id: 'section-16', heading: 'XVI. INDEMNIFICATION', level: 'section', content: [
    'You agree to defend, indemnify, and hold harmless {{STORE_NAME}}, its affiliates, licensors, and service providers, and its and their respective officers, directors, employees, contractors, agents, licensors, suppliers, successors, and assigns from and against any claims, liabilities, damages, judgments, awards, losses, costs, expenses, or fees (including reasonable attorneys\' fees) arising out of or relating to your violation of these Terms or your use of the App.',
  ]},
  { id: 'section-17', heading: 'XVII. SEVERABILITY', level: 'section', content: [
    'If at any time any provision of this Term is or becomes illegal, invalid or unenforceable in any respect, that provision shall be more narrowly construed so that it becomes legal, valid and enforceable or, if this is not possible, deleted. The other terms of this Term shall continue to apply with full force and effect.',
    'You shall not assign or transfer or purport to assign or transfer the contract between you and us to any other person.',
  ]},
  { id: 'section-18', heading: 'XVIII. CONTACT INFORMATION', level: 'section', content: [
    'We reserve the right to respond to your requests, questions, commentaries or suggestions. For these purposes you can use the "Contacts" form available on the app or reach us at:',
    '{{STORE_NAME}}',
    '{{CONTACT_EMAIL}}',
  ]},
]

export const TOS_HEALTH_META = {
  id: 'tos-health',
  label: 'Terms of Use — App Sức khỏe (Health)',
  code: 'CO-TOS-GEN/Template/V2.0/260425',
  variant: 'health' as const,
  docType: 'terms_of_service' as const,
}
