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
                Control No. 24106194. We sell various medium artworks made by fine artist Kader Boly.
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
                our general terms and conditions of use. When applicable (e.g., when making purchases on our Site), 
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
                attributed to you.
              </p>
              <p>
                We may combine your Personal Data with information we collect from and/or about you offline, including 
                from third parties (e.g., accessing the U.S. Postal Service&apos;s national change of address database to 
                verify and update mailing addresses).
              </p>
              <p>
                Personal Data will only be used in accordance with this Policy.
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
                computer or mobile device when you visit a website.
              </p>
              <p>
                By using Cookies, we may: (a) remember you when you return to our Site; (b) keep track of your 
                order as you shop our Site; (c) preserve your shopping bag for later consideration; (d) grant access 
                to the secure parts of the Site; and (e) monitor, improve and customize our web content, our products 
                and services and our promotional and advertising activities.
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 1.2 }}
              className="privacy-policy-section"
            >
              <h2>Personal Data Sharing</h2>
              <p>
                We will never share, sell or license your Personal Data to third parties for their direct marketing 
                purposes. However, we may disclose your Personal Data in connection with any one of the following 
                lawful and legitimate purposes:
              </p>
              <ul>
                <li>With employees, consultants, vendors, and third-party service providers who provide us with business or logistics support</li>
                <li>To comply with a request for information by law enforcement, or to the extent required by applicable law</li>
                <li>If we believe there has been a violation of the Site&apos;s Terms and Conditions</li>
                <li>In connection with any proposed or actual merger, financing or sale or transfer of all or a portion of our assets</li>
                <li>With our affiliates, licensees and partners in furtherance of legitimate business activity</li>
                <li>With your consent or at your direction</li>
              </ul>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 1.4 }}
              className="privacy-policy-section"
            >
              <h2>Securing Personal Data</h2>
              <p>
                Security is extremely important to us. We maintain and regularly update appropriate organizational 
                and technical safeguards (including utilizing SSL technologies) to protect your Personal Data from 
                accidental, unlawful or unauthorized access, disclosure, destruction, loss, alteration or use.
              </p>
              <p>
                Unfortunately, the transmission of data via the Internet is never completely secure. While we make 
                every reasonable effort protect your Personal Data, we cannot guarantee the security of that information 
                in each instance.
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
                in order to use it with another service provider.
              </p>
              <p>
                To stop receiving our newsletters from us, you may: (1) follow the unsubscribe instructions contained 
                in each newsletter email; or (2) contact us with your request via email or by phone.
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 1.8 }}
              className="privacy-policy-section"
            >
              <h2>Children</h2>
              <p>
                We do not knowingly solicit data from, or market to, children under the age of 18. If a parent or 
                guardian becomes aware that his or her child has provided us with Personal Data without their consent, 
                he or she should contact us immediately.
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
