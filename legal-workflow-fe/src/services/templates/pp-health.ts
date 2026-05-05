/**
 * Privacy Policy — Health App Template (Sức khỏe)
 * Source: PRIVACY POLICY - TEMPLATE APP SỨC KHỎE (GG).pdf
 * FULL VERBATIM CONTENT
 */

import type { DocSection } from './pp-general'

export const PP_HEALTH_SECTIONS: DocSection[] = [
  {
    id: 'title', heading: 'PRIVACY POLICY', level: 'document_title',
    content: [
      'This Privacy Policy outlines how we collect, use, and disclose your personal information when you utilize our services. It also explains your privacy rights and the legal protections afforded to you. We are committed to safeguarding the personal information of our users and their contacts.',
      'By using our services, you consent to the collection, use, sharing, and processing of your personal information as described in this policy. We use your personal data to enhance and deliver our services effectively.',
    ],
  },
  // ── I. HEALTH AND WELLNESS DISCLAIMER (unique to health template) ──
  {
    id: 'section-1', heading: 'I. HEALTH AND WELLNESS DISCLAIMER', level: 'section',
    content: [
      'Our App is not a medical device and is not intended for medical diagnosis or treatment purposes. Any health-related data collected, calculated, or displayed by the Service is provided for general fitness and informational wellness purposes only. Our App is not a substitute for professional medical advice, diagnosis, or treatment. Always seek the advice of a qualified healthcare provider with any questions you may have regarding a medical condition. Never disregard professional medical advice or delay in seeking it because of information obtained through our App. Health metrics displayed are based on general estimations and may require compatible hardware (e.g., wearables, supported sensors). Reliance on any information provided by the Service is solely at your own risk.',
    ],
  },
  // ── II. HEALTH DATA AND LIMITATIONS (unique to health template) ──
  {
    id: 'section-2', heading: 'II. HEALTH DATA AND LIMITATIONS', level: 'section',
    content: [
      'Our app may request access to certain health-related data, such as heart rate, step count, or activity level, solely to provide wellness insights or fitness tracking. This data:',
      '- Is used for general fitness and wellness purposes only.',
      '- Is not interpreted or validated as medical-grade data.',
      '- Is not used to diagnose, prevent, or treat any disease.',
      '- Is never shared with third parties without explicit user consent.',
      '- It is only collected from supported devices and may require hardware sensors or wearables.',
    ],
  },
  // ── III. PERSONAL INFORMATION COLLECTED ──
  {
    id: 'section-3', heading: 'III. PERSONAL INFORMATION COLLECTED', level: 'section',
    content: ['Types of Data Collected:'],
  },
  {
    id: 'section-3-1', heading: '1. Personal Information User Provide', level: 'subsection',
    content: [
      'Our Service collects the following information that you directly provide to us:',
      '{{USER_PROVIDED_DATA}}',
    ],
  },
  {
    id: 'section-3-2', heading: '2. Information Collected Automatically', level: 'subsection',
    content: [
      'Our Service automatically gathers the following data when you interact with it:',
      '{{AUTO_COLLECTED_DATA}}',
    ],
  },
  {
    id: 'section-3-3', heading: '3. Data Obtained from Third Parties', level: 'subsection',
    content: [
      'We may also receive the following information about you from third-party sources:',
      '{{THIRD_PARTY_DATA}}',
    ],
  },
  // ── IV. YOUR CONSENT AND USAGE PERSONAL INFORMATION ──
  {
    id: 'section-4', heading: 'IV. YOUR CONSENT AND USAGE PERSONAL INFORMATION', level: 'section', content: [],
  },
  { id: 'section-4-1', heading: '1. Granting Consent:', level: 'subsection', content: ['By registering or creating a profile on our platform, you explicitly agree to our processing of your personal data as detailed in this Privacy Policy.'] },
  { id: 'section-4-2', heading: '2. How We Utilize Your Information:', level: 'subsection', content: [
    'We use the personal information collected to:',
    '- Enhance Service Delivery: Provide and maintain the quality of our services.',
    '- Personalize Experience: Tailor content and advertisements to better match your interests and improve your overall service experience.',
    '- Manage Your Account: Support the management of your service usage, enabling access to various functionalities as a registered user.',
    '- Communicate: Contact you with updates, security alerts, and promotional messages through email or other forms of communication.',
  ]},
  { id: 'section-4-3', heading: '3. Analytical Use and Compliance:', level: 'subsection', content: ['We analyze anonymized or aggregated data to enhance our services and ensure compliance with legal requirements, aiding in the prevention of fraud and illegal activities.'] },
  { id: 'section-4-4', heading: '4. Advertisements and Analytics:', level: 'subsection', content: ['Third-party analytics may be used to understand service usage patterns and improve service delivery. These analytics are derived from data collected through cookies and similar technologies, which do not contain personally identifiable information.'] },
  { id: 'section-4-5', heading: '5. Cookies:', level: 'subsection', content: ['Cookies are utilized to understand user interactions and store preferences related to your service use. You can manage these settings to adjust your privacy preferences.'] },
  { id: 'section-4-6', heading: '6. Your Privacy Rights:', level: 'subsection', content: ['You have the right to opt out of receiving promotional communications and can manage, access, or modify your personal data, except where retained for legitimate business or legal reasons.'] },
  { id: 'section-4-7', heading: '7. Policy Updates:', level: 'subsection', content: ['This Privacy Policy is subject to updates, which will be reflected in the revised document available on our platform. We encourage you to review this policy periodically. Continued engagement with our services after such updates constitutes your acceptance of the terms.', 'By using our services, you confirm that you understand and agree to the terms set out in this Privacy Policy, ensuring a secure and transparent user experience.'] },
  // ── V. SHARING AND DISCLOSURE ──
  {
    id: 'section-5', heading: 'V. SHARING AND DISCLOSURE OF PERSONAL INFORMATION', level: 'section',
    content: ['We do not share your data with other companies, organizations and individuals unless one of the following circumstances applies:'],
  },
  { id: 'section-5-1', heading: '1. Sharing with your Consent:', level: 'subsection', content: [
    '- We do not share your personal information with third parties without your explicit consent. Especially sensitive Health Data, with any third party without your explicit, affirmative consent, unless required by law. Where consent is required for sharing specific data (like Health Data with a partner service you choose to connect), we will seek this consent separately.',
    '- Service Providers: We may share Personal Data with third-party vendors, consultants, and other service providers who perform services on our behalf (e.g., cloud hosting like Google Cloud, customer support platforms, analytics providers like Google Analytics, payment processors like Google Play Billing). These service providers are contractually obligated to protect your data, are granted access only to the information necessary to perform their functions, and are prohibited from using it for other purposes. They will not be granted access to identifiable Health Data unless strictly necessary for providing core service functionality (like secure cloud storage) and subject to robust security and confidentiality agreements.',
  ]},
  { id: 'section-5-2', heading: '2. Legal Compliance and Protection of Rights:', level: 'subsection', content: [
    'We may disclose your Personal Data if required to do so by law or in the good faith belief that such action is necessary to:',
    '- Comply with a legal obligation, subpoena, court order, or other valid legal process.',
    '- Protect and defend our rights or property.',
    '- Prevent or investigate possible wrongdoing in connection with the Service.',
    '- Protect the personal safety of users of the Service or the public.',
    '- Protect against legal liability.',
  ]},
  { id: 'section-5-3', heading: '3. Service Providers and Partners:', level: 'subsection', content: [
    'We may share only the minimum personal information necessary with third parties to provide, improve, promote, and protect our services. These include:',
    '- Service Providers: We engage various service providers who perform functions on our behalf. For instance, we may share personal information such as: Names, email addresses, service usage data, and transaction histories, … with companies that help us with IT services, customer service, and payment processing. These service providers are bound by strict data protection clauses and are only allowed to use your personal information as directed by us to provide the specific services.',
    '- Business Partners: We may share limited data such as: Contact details and demographic information, … with our business partners with whom we collaborate to provide you the best services or promotional offers. This is only done with your explicit consent and is strictly controlled under confidentiality agreements, ensuring compliance with privacy laws and limiting use to the agreed purposes.',
  ]},
  { id: 'section-5-4', heading: '4. Business Transfers:', level: 'subsection', content: ['If we are involved in a merger, acquisition, financing due diligence, reorganization, bankruptcy, receivership, sale of company assets, or transition of service to another provider, your Personal Data may be shared or transferred as part of such a transaction, subject to standard confidentiality arrangements.'] },
  { id: 'section-5-5', heading: '5. Public Interactions:', level: 'subsection', content: ['If you engage in activities on public areas of our services, your information can be seen by others and may be read, collected, or used by them. You are advised to exercise caution when deciding to disclose your personal information in these areas.'] },
  { id: 'section-5-6', heading: '6. Cookies:', level: 'subsection', content: ['We use cookies to understand and save your preferences for future visits and compile aggregate data about site traffic and site interactions. This helps us offer better site experiences and tools in the future. You may manage your cookie preferences through your browser settings.'] },
  // ── VI. APP-SPECIFIC PERMISSIONS ──
  {
    id: 'section-6', heading: 'VI. APP-SPECIFIC PERMISSIONS', level: 'section',
    content: [
      'The main Permissions used by {{APP_NAME}} are described below.',
      '{{PERMISSIONS_BLOCK}}',
      'These permissions are essential for the app to function properly and are strictly used in accordance with {{PLATFORM}}\'s regulations to ensure a secure, efficient, and user-respecting operation. The app prioritizes user rights and privacy, implementing these permissions to enhance user experience without compromising privacy and security.',
    ],
  },
  // ── VII. INFORMATION SECURITY AND TRANSFER ──
  { id: 'section-7', heading: 'VII. INFORMATION SECURITY AND TRANSFER OF PERSONAL INFORMATION', level: 'section', content: [] },
  { id: 'section-7-1', heading: '1. International Data Transfers:', level: 'subsection', content: ['Your personal information may be processed outside your country of residence by our staff, affiliates, or third-party service providers. We take appropriate measures to ensure that your personal information remains protected according to the security standards of our service, regardless of where it is processed.'] },
  { id: 'section-7-2', heading: '2. Safeguarding Measures:', level: 'subsection', content: ['We implement strong contractual arrangements and security measures to protect your data when it is transferred internationally. This includes using encryption, secure data transfer protocols, and ensuring that all data handlers comply with our data protection and privacy standards.'] },
  { id: 'section-7-3', heading: '3. Data Security Practices:', level: 'subsection', content: ['To protect your personal information from unauthorized access, loss, or misuse, we employ a variety of security technologies and procedures. These include encryption, firewalls, and access controls that restrict who can access your data and how it is used. Our security measures are designed to provide a level of protection that matches or exceeds industry standards.'] },
  { id: 'section-7-4', heading: '4. Handling Data Risks:', level: 'subsection', content: ['While we endeavor to secure your data, the transmission of information over the internet can never be guaranteed to be completely secure. We encourage you to take precautions to protect your personal information when using digital services, including monitoring your account settings and access privileges.'] },
  { id: 'section-7-5', heading: '5. Data Security', level: 'subsection', content: ['We implement appropriate technical and organizational security measures designed to protect the security of any personal information we process, including encrypting data at rest and in transit, access controls, and secure development practices. However, please note that no method of transmission over the Internet or method of electronic storage is completely secure. While we strive to use commercially acceptable means to protect your Personal Data, we cannot guarantee its absolute security.'] },
  { id: 'section-7-6', heading: '6. Data Retention And Deletion', level: 'subsection', content: [
    'We retain your Personal Data only for as long as necessary for the purposes stated in this Privacy Policy, unless a longer retention period is required or permitted by law (such as tax, accounting, or other legal requirements).',
    '- Account Information: We generally retain your account information for as long as your account remains active.',
    '- Health Data: We retain your Health Data for as long as your account remains active or as needed to provide you with the features of the Services you use, unless you request earlier deletion.',
    '- Usage Data: Usage data may be retained for a shorter period for internal analysis purposes unless it is used to strengthen security, improve the functionality of our Services, or we are legally obligated to retain this data for longer periods.',
    'When your account is deleted or upon receiving a valid data deletion request, we will securely delete or anonymize your Personal Data according to our internal procedures and applicable law, subject to any legal obligations or legitimate business needs (e.g., fraud prevention, dispute resolution) requiring us to retain certain information. Please note that residual copies may take some time to be fully removed from backup systems.',
  ]},
  { id: 'section-7-7', heading: '7. Correcting and Updating Your Information:', level: 'subsection', content: ['You have the right to request access to, correction of, or deletion of your personal information. If your personal data changes, or if you no longer wish to use our service, you may correct, update, or remove the information by making a direct request to us.'] },
  // ── VIII-XI same structure as general but with health-specific numbering ──
  { id: 'section-8', heading: 'VIII. ACCESSING AND UPDATING PERSONAL INFORMATION', level: 'section', content: [] },
  { id: 'section-8-1', heading: '1. Your Rights to Access and Control Personal Data:', level: 'subsection', content: ['You have the right to access, review, and manage your personal data stored by us. Under applicable laws, you can request information about the data we hold on you, as well as request updates, corrections, or deletions of any inaccuracies.'] },
  { id: 'section-8-2', heading: '2. How to Manage Your Information:', level: 'subsection', content: ['You can exercise your data protection rights through several options:', 'Update and Correct: Directly modify your personal details via your account settings.', 'Privacy Controls: Adjust settings to manage the use of your data, including opting out of targeted advertising and managing communication preferences.'] },
  { id: 'section-8-3', heading: '3. Limitations on Access:', level: 'subsection', content: ['In certain circumstances, as permitted or required by law, your ability to access or control your personal data may be limited.'] },
  { id: 'section-8-4', heading: '4. Processing Requests:', level: 'subsection', content: ['We endeavor to promptly fulfill requests to access or modify personal information. You can initiate these requests through the contact options available on our platform.'] },
  { id: 'section-8-5', heading: '5. Additional Support:', level: 'subsection', content: ['If certain personal data cannot be accessed or controlled via our standard tools or if you have specific inquiries regarding your data rights, please reach out to us directly for assistance.'] },
  { id: 'section-8-6', heading: '6. Transparency and Accountability:', level: 'subsection', content: ['We regularly review and report on the requests we receive to access or control personal data, ensuring transparency and accountability in our data handling practices.'] },
  // ── IX. MINORS ──
  { id: 'section-9', heading: 'IX. MINORS', level: 'section', content: [] },
  { id: 'section-9-1', heading: '1. Data Collection and Consent:', level: 'subsection', content: ['Our Service is not intended for use by children under the age of 13 (or a higher age threshold if required by applicable law in your jurisdiction). We do not knowingly collect personally identifiable information from children under this age without verifiable parental consent. If we become aware that we have collected Personal Data from a child without verification of parental consent, we will take steps to remove that information from our servers promptly. If you are a parent or guardian and you are aware that your child has provided us with Personal Data, please contact us.'] },
  { id: 'section-9-2', heading: '2. Parental Rights:', level: 'subsection', content: ['Parents or guardians have the right to review, manage, and delete their child\'s information. We provide tools and support to facilitate these actions.'] },
  { id: 'section-9-3', heading: '3. Revoking Consent:', level: 'subsection', content: ['At any time, parents or guardians can revoke their consent and request the deletion of their child\'s information from our systems.'] },
  { id: 'section-9-4', heading: '4. Reporting Issues:', level: 'subsection', content: ['For issues regarding the protection of minors\' data, please contact us immediately.'] },
  // ── X. CHANGES ──
  { id: 'section-10', heading: 'X. CHANGES TO THIS PRIVACY POLICY', level: 'section', content: [
    'We may revise our Privacy Policy from time to time to reflect changes in our practices or service offerings. When updates are made, we will notify you by sending an email and/or displaying a prominent notice on our service. Additionally, we will update the \'Last updated\' date at the top of the Privacy Policy, which can be viewed on this page.',
    'For significant changes, we may also send a push notification directly through the service.',
    'We encourage you to review our Privacy Policy periodically to stay informed of how we are protecting the personal information we collect. Continued use of the service after any updates signifies your agreement to the revised policy.',
  ]},
  // ── XI. CONTACT ──
  { id: 'section-11', heading: 'XI. CONTACT', level: 'section', content: [
    'If you have any questions about our Privacy Policy or wish to make a request regarding certain personal information, you are encouraged to contact us. The contact information is:',
    '{{STORE_NAME}}',
    '{{CONTACT_EMAIL}}',
  ]},
]

export const PP_HEALTH_META = {
  id: 'pp-health',
  label: 'Privacy Policy — App Sức khỏe (Health)',
  code: 'CO-PP-GEN/Template/V2.0/260425',
  variant: 'health' as const,
  docType: 'privacy_policy' as const,
}
