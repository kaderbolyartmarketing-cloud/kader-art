'use client';

import { motion } from 'framer-motion';
import Header from '../../components/header';
import Footer from '../../components/footer';

export default function PrivacyPolicyPage() {
  return (
    <div className="privacy-policy-page">
      <Header />
      
      {/* Main Content */}
      <main className="privacy-policy-page-main">
        <div className="privacy-policy-page-container">
          {/* Page Title */}
          <div className="privacy-policy-page-title-section">
            <motion.h1 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.2 }}
              className="privacy-policy-page-title"
            >
              PRIVACY POLICY
            </motion.h1>
            <motion.p 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.4 }}
              className="privacy-policy-page-date"
            >
              Updated: June 12, 2025
            </motion.p>
          </div>

          {/* Content */}
          <div className="privacy-policy-content">
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.6 }}
              className="privacy-policy-section"
            >
              <h2>Introduction and Overview</h2>
              <p>
                Kader Boly Art, LLC (&quot;we&quot;, &quot;us&quot; or &quot;our&quot;) is a Georgia, USA domestic limited liability company, 
                located at 3535 South Fulton Ave, Unit 101 B Hapeville, GA 30354, USA, Georgia Corporations Division 
                Control No. 24106194.  We sell various medium artworks made by fine artist Kader Boly ( 
                <a href="https://www.kaderboly.art/about" className="privacy-policy-link" target="_blank" rel="noopener noreferrer">https://www.kaderboly.art/about</a>).
              </p>
              <p>
                We respect your privacy regarding information we may collect from you while visiting or utilizing any 
                of the services on our website KaderBoly.Art (the &quot;Site&quot;). Accordingly, we have adopted this privacy 
                policy (&quot;Privacy Policy&quot; or the &quot;Policy&quot;) to explain what information may be collected on our Site, 
                how we use the information, our protocols for safeguarding your Personal Data (defined below), and 
                under what circumstances we may disclose certain information to third parties.
              </p>
              <p>
                When visiting or using our Site for any purpose, including whenever submitting any Personal Data 
                (defined below), you acknowledge that you have reviewed and understood this Policy and agree to its 
                terms. If you have any questions, comments, or concerns regarding this Policy, or if you would like 
                to update any information you provided or change how it is used, please contact us via email: 
                <a href="mailto:KaderBoly.1031@gmail.com" className="privacy-policy-link">KaderBoly.1031@gmail.com</a>, 
                or by phone: <a href="tel:+15053038847" className="privacy-policy-link">(505) 303-8847</a>.
              </p>
              <p>
                Whenever visiting or using our Site for any purposes, you also agree to comply with, and be bound by, 
                our general terms and conditions of use (<a href="/terms-of-service" className="privacy-policy-link">Terms and Conditions</a>). When applicable (e.g., when making purchases on our Site), 
                you also agree to our Terms of Sale as set forth in the Terms and Conditions.
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.8 }}
              className="privacy-policy-section"
            >
              <h2>Personal Data versus non-Personal Data</h2>
              <p>
                For purposes of this Policy, personal data (&quot;Personal Data&quot;) means: any information relating to a 
                natural person who can be identified, directly or indirectly, by reference to information you provide 
                to us. Personal Data you elect to provide may include, for example without limitation: name, email 
                address, phone number, billing/shipping address, payment/credit card information, details on the items 
                purchased/returned, product preferences, and other information you choose to provide that can be 
                attributed to you.  This information may be collected, for example, when using our Site to make 
                purchases, submit comments or documents, contact customer service, or while interacting with us or 
                our Site in other ways.
              </p>
              <p>
                We may combine your Personal Data with information we collect from and/or about you offline, including 
                from third parties (e.g., accessing the U.S. Postal Service&apos;s national change of address database to 
                verify and update mailing addresses).
              </p>
              <p>
                Personal Data will only be used in accordance with this Policy.
              </p>
              <p>
                We may also automatically collect information from you when you access our Site that is non-personally 
                identifying (i.e., non-Personal Data), including your browser type, operating system, pages accessed on 
                our Site, links clicked, time spent on the Site, referring site, date/time of each visit, and your 
                general location. Subject to applicable law, we treat this information as non-Personal Data and may use 
                this information to tailor the content of our Site and enhance user experiences. From time to time, we 
                may disclose non-Personal Data in the aggregate, including when publishing Site user trends.
              </p>
              <p>
                Our Site is hosted and managed in the United States (&quot;U.S.&quot;), and all Personal Data collected is 
                processed in the U.S.  We endeavor to comply with all applicable state and federal U.S. laws governing 
                the use and safeguarding of Personal Data, as well as the European Union General Data Protection 
                Regulations as applicable.
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 1.0 }}
              className="privacy-policy-section"
            >
              <h2>Cookies And Other Tracking Technology</h2>
              <p>
                We use &quot;cookies,&quot; &quot;web beacons&quot; and other tracking technologies (collectively &quot;Cookies&quot;), which 
                sometimes distinguish you from other visitors to our Site, to understand better how you interact 
                with our Site and online communications. A cookie is a small text file that may be stored on your 
                computer or mobile device when you visit a website. Cookies enable our Site to recognize your device 
                upon future visits. Web beacons, typically a one-pixel image on a webpage or in an email, are used 
                to communicate information from your computer to a website, such as the IP address of the computer 
                that downloaded the page on which the beacon appears and browsing activity. By using Cookies, we may: 
                (a) remember you when you return to our Site; (b) keep track of your order as you shop our Site; 
                (c) preserve your shopping bag for later consideration; (d) grant access to the secure parts of the 
                Site; and (e) monitor, improve and customize our web content, our products and services and our 
                promotional and advertising activities. You can manage, refuse or block Cookies at any time through 
                the settings in your web browser. However, by doing so, you may not be able to access or use certain 
                features of our Site.
              </p>
              <p>
                In addition, we (directly or through third party service providers) may collect personal information 
                about our visitors&apos; online activities over time and across third party websites. Some web browsers 
                and devices permit you to broadcast a preference that you do not want to be &quot;tracked&quot; online. Our 
                Site is not designed to respond to &quot;do not track&quot; signals received from browsers or other mechanisms.
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 1.2 }}
              className="privacy-policy-section"
            >
              <h2>Remarketing and Advertising</h2>
              <p>
                We use Cookies (defined above) to support remarketing and targeted advertising efforts. These 
                technologies help us display relevant advertisements to users who have previously visited our website, 
                across various websites, platforms, and applications.
              </p>
              <p>
                <strong>How Remarketing Works.</strong> We may partner with third-party advertising networks, such as 
                Google ® Ads, Facebook ® Ads (Meta), and other platforms that utilize Cookies and tracking pixels to 
                display our ads after you visit our site. These technologies allow us to understand your interests 
                based on your browsing behavior and to deliver personalized ads that are more relevant to you. These 
                ads may appear across the internet, including on websites and apps that are not affiliated with us. 
                This is commonly referred to as &quot;remarketing&quot; or &quot;retargeting.&quot;
              </p>
              <p>
                <strong>Your Choices and Control.</strong> You can manage your preferences regarding Cookies and tracking 
                technologies through: (a) Your browser settings (to block or delete Cookies); or (b) opt-out tools 
                provided by third-party platforms, including for example Google ® Ads Settings and Facebook ® Ad 
                Preferences.  Be sure to review each of these platforms&apos; respective privacy policies.
              </p>
              <p>
                Please note that opting out of remarketing does not prevent you from seeing ads altogether. It only 
                affects the personalization and relevance of the ads shown to you.
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 1.4 }}
              className="privacy-policy-section"
            >
              <h2>Personal Data Sharing</h2>
              <p>
                We will never share, sell or license your Personal Data to third parties for their direct marketing 
                purposes.  However, we may disclose your Personal Data in connection with any one of the following 
                lawful and legitimate purposes:
              </p>
              <p>
                With employees, consultants, vendors, and third-party service providers who provide us with business 
                or logistics support, including payment processing services, who use the information solely to fulfill 
                our legitimate business purpose and only after they have agreed not to use the information for any 
                other purpose and have provided written assurances the information will be safeguarded.
              </p>
              <p>
                To comply with a request for information by law enforcement, or to the extent required by applicable 
                law, regulation or legal process.  We will provide prompt notice to you in the event we receive notice 
                that we must disclose your information in compliance with law.
              </p>
              <p>
                If we believe there has been a violation of the Site&apos;s Terms and Conditions, any user agreements 
                or policies, or to protect the rights, property and safety of us or a third party.
              </p>
              <p>
                In connection with any proposed or actual merger, financing or sale or transfer of all or a portion 
                of our assets or business to another entity that is subject to a non-disclosure agreement.
              </p>
              <p>
                With our affiliates, licensees and partners in furtherance of legitimate business activity who use 
                the information solely in connection with those purposes and only after they have agreed not to use 
                the information for any other purpose and have provided written assurances the information will be 
                safeguarded.
              </p>
              <p>
                With your consent or at your direction.
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 1.6 }}
              className="privacy-policy-section"
            >
              <h2>Personal Data Use</h2>
              <p>
                In addition to other legitimate uses of non-Personal Data, we may use your Personal Data for the 
                following legitimate and lawful business purposes:
              </p>
              <p>
                Furnish the products and services you request, process your transactions and send you related 
                information, such as order and shipping confirmations and receipts.
              </p>
              <p>
                Provide customer support and respond to your comments, questions and requests.
              </p>
              <p>
                Marketing to you, including notifying you of products, services, offers, promotions, events and 
                features you may be interested in.
              </p>
              <p>
                Facilitate and personalize your shopping experience in our stores and online.
              </p>
              <p>
                Develop and improve our products, services, this website and our stores.
              </p>
              <p>
                Monitor and analyze trends, usage and activities.
              </p>
              <p>
                Manage your online account(s) and provide updates, security alerts and administrative messages.
              </p>
              <p>
                Detect and prevent fraud and protect the security of this Site and our operations.
              </p>
              <p>
                Fulfill any other legitimate and lawful business purpose for which the information was collected.
              </p>
              <p>
                In addition, we may use a third-party payment service provider to process payments, [Squarespace 
                Payments and/or Stripe] (a PCI Service Provider Level 1 certified platform), who will store, collect 
                and process your payment details over SSL (Secure Sockets Layer). When using Stripe, our servers will 
                not have access to your sensitive payment details.  Be sure to review the provider&apos;s privacy policy.
              </p>
              <p>
                <strong>E-Commerce/Payment Processing.</strong> If you wish to engage in transactions with us – by 
                purchasing products or services – you may be asked to provide Personal Data that includes 
                financial/banking/credit card information required to process those transactions. We collect such 
                information only to the extent necessary to fulfill the purpose of the transaction. You have the 
                right to refuse to provide any of that information – or any other Personal Data that we request.  
                However, failure to provide the requested information may limit your ability to transact with us or 
                to utilize our Site for particular purposes.
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 1.8 }}
              className="privacy-policy-section"
            >
              <h2>Securing Personal Data</h2>
              <p>
                Security is extremely important to us. We maintain and regularly update appropriate organizational 
                and technical safeguards (including utilizing SSL technologies) to protect your Personal Data from 
                accidental, unlawful or unauthorized access, disclosure, destruction, loss, alteration or use. Please 
                check the URL line of your browser when submitting information. When the letters in the URL line change 
                from &quot;http&quot; to &quot;https,&quot; the &quot;s&quot; is an indication that you are now in a secure area employing SSL.
              </p>
              <p>
                Unfortunately, the transmission of data via the Internet is never completely secure. While we make 
                every reasonable effort protect your Personal Data, we cannot guarantee the security of that information 
                in each instance.  Consistent with applicable law, we will notify you in the event of a data breach 
                or threatened breach that may compromise your Personal Data. If you prefer to transact or communicate 
                with us via telephone, please call us at (505) 303-8847 and one of our customer service representatives 
                will be happy to assist you.
              </p>
              <p>
                <strong>Password Protection.</strong> When you store information in an online account, we ask that you 
                protect such information with a strong password. Please take care to protect your password and do not 
                share it with others. We will never ask you for your password.
              </p>
              <p>
                <strong>Third-Party Sites.</strong> From time to time our Site may contain links to other sites operated 
                by persons or entities that are not affiliated with us. These third-party sites may have different 
                privacy policies, which you should review if you access those sites. We are not responsible for the 
                content or practices of any site or platform not affiliated with us.
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 1.6 }}
              className="privacy-policy-section"
            >
              <h2>Your Choices/Preferences Regarding Personal Data</h2>
              <p>
                You may access the Personal Data we obtained from you, and review, correct, update, block or delete 
                any such information. You also have the right to obtain a machine-readable copy of your Personal Data 
                in order to use it with another service provider. Please submit your detailed request, along with your 
                name and contact information, via email or by phone (refer to the above contact information). Please 
                note that, consistent with applicable law, we may retain certain information as required by law or for 
                our legitimate business purposes (such as record keeping/record retention or tax purposes).
              </p>
              <p>
                To stop receiving our newsletters from us, you may: (1) follow the unsubscribe instructions contained 
                in each newsletter email; or (2) contact us with your request via email or by phone. We will process 
                your request within a reasonable time frame, but you may, in the interim, receive previously scheduled 
                communications from us.
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 1.8 }}
              className="privacy-policy-section"
            >
              <h2>Personal Data Retention</h2>
              <p>
                Consistent with applicable law, we will retain your Personal Data as long as reasonably necessary for 
                legitimate business purposes (e.g., record keeping or tax purposes) or as may be required by law.
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 2.0 }}
              className="privacy-policy-section"
            >
              <h2>Children</h2>
              <p>
                We do not knowingly solicit data from, or market to, children under the age of 18. If a parent or 
                guardian becomes aware that his or her child has provided us with Personal Data without their consent, 
                he or she should contact us immediately. Except to retain an internal copy to comply with law, we will 
                promptly delete the information.  We will never use the child&apos;s Personal Data for any other purpose.
              </p>
            </motion.div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <Footer />
    </div>
  );
}
