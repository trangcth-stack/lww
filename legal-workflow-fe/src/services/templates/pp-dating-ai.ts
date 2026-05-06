/**
 * Privacy Policy — AI Dating 18+ Template
 * Source: TEMPLATE PRIVACY POLICY - AI Dating 18+.pdf
 * FULL VERBATIM CONTENT — includes AI disclaimer, content notice, 18+ age clause
 */

import type { DocSection } from './pp-general'

export const PP_DATING_AI_SECTIONS: DocSection[] = [
  {
    id: 'title', heading: 'PRIVACY POLICY', level: 'document_title',
    content: [
      'This Privacy Policy outlines how {{STORE_NAME}} ("we," "us," or "our") collect, use, and disclose your personal information when you use any of our mobile applications available on the {{PLATFORM}} (collectively, the "Apps") and related services. It also explains your privacy rights and the legal protections afforded to you. We are committed to safeguarding the personal information of our users and their contacts.',
      'The app is designed as a simulated conversational companion. While the AI may engage in friendly or romantic expressions, all such interactions are artificial and do not involve real human emotions, intent, or relationships.',
      'By using any of our Apps or services, you consent to the collection, use, sharing, and processing of your personal information as described in this policy. We use your personal data to enhance and deliver our services effectively.',
    ],
  },
  // ── I. PERSONAL INFORMATION COLLECTED ──
  { id: 'section-1', heading: 'I. PERSONAL INFORMATION COLLECTED', level: 'section', content: ['Types of Data Collected:'] },
  { id: 'section-1-1', heading: '1. Personal Information User Provide', level: 'subsection', content: [
    'Our Service automatically gathers data when you interact with it, enabling us to better understand your needs and enhance your experience.',
    '- Profile Info (Optional): Optional name, age, and avatar info for personalized interaction.',
  ]},
  { id: 'section-1-2', heading: '2. Information Collected Automatically', level: 'subsection', content: [
    '- Chat Interaction Logs: Collected in anonymized form to improve AI response quality, with your consent.',
    '- User Preferences: Collected to personalize your experience, including avatar, voice, personality, relationship style, and romantic tone.',
    '- Cookies: Our services utilize cookies to collect information to enhance user experience, understand user engagement and improve our services.',
  ]},
  { id: 'section-1-3', heading: '3. Data Obtained from Third Parties', level: 'subsection', content: [
    '- Operating System Information: We gather details about the operating system version and type from third parties to ensure compatibility and optimize our app\'s performance.',
    '- Device-Related Information: Information about your device, including model, screen resolution, and language settings, is obtained from third parties.',
    '- App Launches: Tracks app usage frequency and duration.',
    '- Crash Reports: We collect data on app crashes and error logs from third parties to help identify issues and implement timely fixes, enhancing app stability.',
    '- Performance Metrics: Performance-related data such as response times and success rates are collected from third parties.',
    '- Other Sources: Data about you may also be collected from publicly available sources to further enhance our services and customer understanding.',
  ]},
  // ── II. YOUR CONSENT AND USAGE ──
  { id: 'section-2', heading: 'II. YOUR CONSENT AND USAGE PERSONAL INFORMATION', level: 'section', content: [] },
  { id: 'section-2-1', heading: '1. Granting Consent:', level: 'subsection', content: ['By registering or creating a profile on our platform, you explicitly agree to our processing of your personal data as detailed in this Privacy Policy.'] },
  { id: 'section-2-2', heading: '2. How We Utilize Your Information:', level: 'subsection', content: [
    'We use the personal information collected to:',
    '- Enhance Service Delivery: Provide and maintain the quality of our services.',
    '- Personalize Experience: Tailor content and advertisements to better match your interests and improve your overall service experience.',
    '- Manage Your Account: Support the management of your service usage, enabling access to various functionalities as a registered user.',
    '- Communicate: Contact you with updates, security alerts, and promotional messages through email or other forms of communication.',
    '- Security and Fraud Prevention: To detect, prevent, and address fraud, security risks, and other malicious or illegal activity.',
    '- Legal Compliance: To comply with applicable laws, regulations, legal processes, and governmental requests.',
    '- Enforcing Terms: To enforce our Terms of Use and other policies.',
  ]},
  { id: 'section-2-3', heading: '3. Analytical Use and Compliance:', level: 'subsection', content: ['We analyze anonymized or aggregated data to enhance our services and ensure compliance with legal requirements, aiding in the prevention of fraud and illegal activities.'] },
  { id: 'section-2-4', heading: '4. Advertisements and Analytics:', level: 'subsection', content: ['Third-party analytics may be used to understand service usage patterns and improve service delivery. These analytics are derived from data collected through cookies and similar technologies, which do not contain personally identifiable information.'] },
  // ── UNIQUE: Content Notice (dating-specific) ──
  { id: 'section-2-5', heading: '5. Content Notice:', level: 'subsection', content: [
    'Some profile images or conversations within the app may contain suggestive or mature themes intended for adult audiences. We do not allow explicit sexual content, and all user-generated content must comply with our community guidelines.',
    'Users are responsible for the content they upload or share. We provide reporting and moderation tools to maintain a respectful and appropriate environment for all users.',
  ]},
  // ── UNIQUE: AI-Generated Responses (dating-specific) ──
  { id: 'section-2-6', heading: '6. AI-Generated Responses', level: 'subsection', content: [
    'The chat responses within the app are generated by artificial intelligence (AI) and are not created by real people. All interactions are simulated and intended for entertainment and companionship purposes only.',
    'AI-generated responses may reflect patterns based on generalized training data and do not represent factual advice, opinions, or emotional awareness.',
    'Users are advised not to rely on these interactions for real-life decision-making or mental health guidance.',
  ]},
  { id: 'section-2-7', heading: '7. Cookies:', level: 'subsection', content: ['Cookies are utilized to understand user interactions and store preferences related to your service use. You can manage these settings to adjust your privacy preferences.'] },
  { id: 'section-2-8', heading: '8. Your Privacy Rights:', level: 'subsection', content: [
    'You have the right to opt out of receiving promotional communications and can manage, access, or modify your personal data, except where retained for legitimate business or legal reasons.',
    'To protect our community, we offer built-in tools for blocking and reporting users who engage in inappropriate, abusive, or suspicious behavior.',
    'All reports are reviewed by our moderation team. Repeated or severe violations may lead to account suspension or removal.',
  ]},
  { id: 'section-2-9', heading: '9. Policy Updates:', level: 'subsection', content: ['This Privacy Policy is subject to updates, which will be reflected in the revised document available on our platform. We encourage you to review this policy periodically. Continued engagement with our services after such updates constitutes your acceptance of the terms.', 'By using our services, you confirm that you understand and agree to the terms set out in this Privacy Policy, ensuring a secure and transparent user experience.'] },
  // ── III. SHARING AND DISCLOSURE ──
  { id: 'section-3', heading: 'III. SHARING AND DISCLOSURE OF PERSONAL INFORMATION', level: 'section', content: ['We do not share your data with other companies, organizations and individuals unless one of the following circumstances applies:'] },
  { id: 'section-3-1', heading: '1. Sharing with your Consent:', level: 'subsection', content: ['- We do not share your personal information with third parties without your explicit consent. Where consent is required for sharing specific data, we will seek this consent separately.'] },
  { id: 'section-3-2', heading: '2. Legal Compliance and Protection of Rights:', level: 'subsection', content: ['We may disclose your Personal Data if required to do so by law or in the good faith belief that such action is necessary to:', '- Comply with a legal obligation, subpoena, court order, or other valid legal process.', '- Protect and defend our rights or property.', '- Prevent or investigate possible wrongdoing in connection with the Service.', '- Protect the personal safety of users of the Service or the public.', '- Protect against legal liability.'] },
  { id: 'section-3-3', heading: '3. Service Providers and Partners:', level: 'subsection', content: [
    'We may share only the minimum personal information necessary with third parties to provide, improve, promote, and protect our services. These include:',
    '- Service Providers: We may share Personal Data with third-party vendors, consultants, and other service providers who perform services on our behalf (e.g., cloud hosting, data storage, payment processing (e.g., Apple App Store In-App Purchase, Google Play Billing), customer support, analytics (e.g., Google Analytics, Firebase Analytics), marketing, and advertising (e.g., Google AdMob, Apple Search Ads). These service providers are contractually obligated to protect your data, and are granted access only to the information necessary to perform their functions. They are prohibited from using your personal information for other purposes.',
    '- Business Partners: We may share limited data such as: Contact details and demographic information, … with our business partners with whom we collaborate to provide you the best services or promotional offers. This is only done with your explicit consent and is strictly controlled under confidentiality agreements.',
  ]},
  { id: 'section-3-4', heading: '4. Business Transfers:', level: 'subsection', content: ['If we are involved in a merger, acquisition, financing due diligence, reorganization, bankruptcy, receivership, sale of company assets, or transition of service to another provider, your Personal Data may be shared or transferred as part of such a transaction, subject to standard confidentiality arrangements.'] },
  { id: 'section-3-5', heading: '5. Public Interactions:', level: 'subsection', content: ['If you engage in activities on public areas of our services, your information can be seen by others and may be read, collected, or used by them. You are advised to exercise caution when deciding to disclose your personal information in these areas.'] },
  { id: 'section-3-6', heading: '6. Cookies:', level: 'subsection', content: ['We use cookies to understand and save your preferences for future visits and compile aggregate data about site traffic and site interactions. This helps us offer better site experiences and tools in the future. You may manage your cookie preferences through your browser settings.'] },
  // ── IV. APP-SPECIFIC PERMISSIONS ──
  { id: 'section-4', heading: 'IV. APP-SPECIFIC PERMISSIONS', level: 'section', content: [
    'The main Permissions used by {{APP_NAME}} are described below.',
    '{{PERMISSIONS_BLOCK}}',
    'These permissions are essential for the app to function properly and are strictly used in accordance with {{PLATFORM}}\'s regulations to ensure a secure, efficient, and user-respecting operation. The app prioritizes user rights and privacy, implementing these permissions to enhance user experience without compromising privacy and security.',
  ]},
  // ── V-VIII: same as general template structure ──
  { id: 'section-5', heading: 'V. INFORMATION SECURITY AND TRANSFER OF PERSONAL INFORMATION', level: 'section', content: [] },
  { id: 'section-5-1', heading: '1. International Data Transfers:', level: 'subsection', content: ['Your personal information may be transferred to and processed in countries outside of your country of residence, including where our servers are located or where our service providers operate. These countries may have data protection laws that are different from those in your jurisdiction.', 'We take appropriate measures to ensure that your personal information remains protected according to the security standards outlined in this Privacy Policy, regardless of where it is processed. This includes implementing strong contractual arrangements (such as Standard Contractual Clauses) and security measures to protect your data during international transfers.'] },
  { id: 'section-5-2', heading: '2. Safeguarding Measures:', level: 'subsection', content: ['We implement strong contractual arrangements and security measures to protect your data when it is transferred internationally. This includes using encryption, secure data transfer protocols, and ensuring that all data handlers comply with our data protection and privacy standards.'] },
  { id: 'section-5-3', heading: '3. Data Security Practices:', level: 'subsection', content: ['To protect your personal information from unauthorized access, loss, or misuse, we employ a variety of security technologies and procedures. These include encryption, firewalls, and access controls that restrict who can access your data and how it is used.'] },
  { id: 'section-5-4', heading: '4. Handling Data Risks:', level: 'subsection', content: ['While we endeavor to secure your data, the transmission of information over the internet can never be guaranteed to be completely secure. We encourage you to take precautions to protect your personal information when using digital services.'] },
  { id: 'section-5-5', heading: '5. Data Security', level: 'subsection', content: ['We implement appropriate technical and organizational security measures designed to protect the security of any personal information we process, including encrypting data at rest and in transit, access controls, and secure development practices. However, please note that no method of transmission over the Internet or method of electronic storage is completely secure.'] },
  { id: 'section-5-6', heading: '6. Data Retention And Deletion', level: 'subsection', content: [
    'We retain your Personal Data only for as long as necessary for the purposes stated in this Privacy Policy, unless a longer retention period is required or permitted by law.',
    '- Account Information: We generally retain your account information for as long as your account remains active.',
    '- User-Generated Content and Usage Data: We retain user-generated content and usage data for as long as necessary to provide the services you use or for legitimate business purposes, unless you request earlier deletion.',
    '- Other Data: Other types of data are retained for periods necessary to fulfill the purposes for which they were collected.',
    'When your account is deleted or upon receiving a valid data deletion request, we will securely delete or anonymize your Personal Data according to our internal procedures and applicable law.',
  ]},
  { id: 'section-5-7', heading: '7. Correcting and Updating Your Information:', level: 'subsection', content: ['You have the right to request access to, correction of, or deletion of your personal information.'] },
  // ── VI. ACCESSING AND UPDATING ──
  { id: 'section-6', heading: 'VI. ACCESSING AND UPDATING PERSONAL INFORMATION', level: 'section', content: [] },
  { id: 'section-6-1', heading: '1. Your Rights to Access and Control Personal Data:', level: 'subsection', content: ['You have the right to access, review, and manage your personal data stored by us.'] },
  { id: 'section-6-2', heading: '2. How to Manage Your Information:', level: 'subsection', content: ['You can exercise your data protection rights through several options:', 'Update and Correct: Directly modify your personal details via your account settings.', 'Privacy Controls: Adjust settings to manage the use of your data, including opting out of targeted advertising and managing communication preferences.'] },
  { id: 'section-6-3', heading: '3. Limitations on Access:', level: 'subsection', content: ['In certain circumstances, as permitted or required by law, your ability to access or control your personal data may be limited.'] },
  { id: 'section-6-4', heading: '4. Processing Requests:', level: 'subsection', content: ['We endeavor to promptly fulfill requests to access or modify personal information.'] },
  { id: 'section-6-5', heading: '5. Additional Support:', level: 'subsection', content: ['If certain personal data cannot be accessed or controlled via our standard tools, please reach out to us directly for assistance.'] },
  { id: 'section-6-6', heading: '6. Transparency and Accountability:', level: 'subsection', content: ['We regularly review and report on the requests we receive to access or control personal data.'] },
  // ── VII. MINORS — with explicit 18+ clause ──
  { id: 'section-7', heading: 'VII. MINORS', level: 'section', content: [] },
  { id: 'section-7-1', heading: '1. Data Collection and Consent:', level: 'subsection', content: ['Our Service is not intended for use by children under the age of 13 (or a higher age threshold if required by applicable law in your jurisdiction). We do not knowingly collect personally identifiable information from children under this age without verifiable parental consent. If we become aware that we have collected Personal Data from a child without verification of parental consent, we will take steps to remove that information from our servers promptly. If you are a parent or guardian and you are aware that your child has provided us with Personal Data, please contact us.'] },
  { id: 'section-7-2', heading: '2. Parental Rights:', level: 'subsection', content: ['Parents or guardians have the right to review, manage, and delete their child\'s information. We provide tools and support to facilitate these actions.'] },
  { id: 'section-7-3', heading: '3. Revoking Consent:', level: 'subsection', content: ['At any time, parents or guardians can revoke their consent and request the deletion of their child\'s information from our systems.'] },
  // ── UNIQUE: Explicit 18+ Age Restriction ──
  { id: 'section-7-4', heading: '4. Explicit Age Restriction Clause:', level: 'subsection', content: [
    'Our services are strictly intended for individuals who are 18 years of age or older. We do not knowingly collect or process personal information from users under this age.',
    'By using the app, you confirm that you meet the minimum age requirement. If we become aware that a user is under 18, we will promptly take steps to terminate the account and delete related data.',
    'If you believe that someone underage is using the app, please contact us immediately at {{CONTACT_EMAIL}}.',
  ]},
  { id: 'section-7-5', heading: '5. Reporting Issues:', level: 'subsection', content: ['For issues regarding the protection of minors\' data, please contact us immediately.'] },
  // ── VIII. CHANGES ──
  { id: 'section-8', heading: 'VIII. CHANGES TO THIS PRIVACY POLICY', level: 'section', content: [
    'We may revise our Privacy Policy from time to time to reflect changes in our practices or service offerings. When updates are made, we will notify you by sending an email and/or displaying a prominent notice on our service. Additionally, we will update the \'Last updated\' date at the top of the Privacy Policy, which can be viewed on this page.',
    'For significant changes, we may also send a push notification directly through the service.',
    'We encourage you to review our Privacy Policy periodically to stay informed of how we are protecting the personal information we collect. Continued use of the service after any updates signifies your agreement to the revised policy.',
  ]},
  // ── IX. CONTACT ──
  { id: 'section-9', heading: 'IX. CONTACT', level: 'section', content: [
    'If you have any questions about our Privacy Policy or wish to make a request regarding certain personal information, you are encouraged to contact us. The contact information is:',
    '{{STORE_NAME}}',
    '{{CONTACT_EMAIL}}',
  ]},
]

export const PP_DATING_AI_META = {
  id: 'pp-dating-ai',
  label: 'Privacy Policy — AI Dating 18+',
  code: 'CO-PP-GEN/Template/V2.0/260425',
  variant: 'dating_ai' as const,
  docType: 'privacy_policy' as const,
}
