'use client';

import { motion } from 'framer-motion';
import Header from '../../components/header';
import Footer from '../../components/footer';

export default function TermsOfServicePage() {
  return (
    <div className="terms-of-service-page">
      <Header />
      
      {/* Main Content */}
      <main className="terms-of-service-page-main">
        <div className="terms-of-service-page-container">
          {/* Page Title */}
          <div className="terms-of-service-page-title-section">
            <motion.h1 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.2 }}
              className="terms-of-service-page-title"
            >
              TERMS AND CONDITIONS
            </motion.h1>
            <motion.p 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.4 }}
              className="terms-of-service-page-date"
            >
              Updated: June 12, 2025
            </motion.p>
          </div>

          {/* Content */}
          <div className="terms-of-service-content">
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.6 }}
              className="terms-of-service-section"
            >
              <h2>Introduction and Overview</h2>
              <p>
                Welcome to the website (&quot;Site&quot;) of fine artist Kader Boly and Kader Boly Art, LLC (collectively, 
                &quot;Kader Boly&quot;, &quot;we&quot;, &quot;us&quot; or &quot;our&quot;) at Kaderboly.art. The following terms and conditions (the 
                &quot;Terms and Conditions&quot;) govern your use of our Site. By accessing, viewing or utilizing our Site 
                for any purpose, you accept, and agree to comply with: (a) these Terms and Conditions, and (b) our 
                Privacy Policy. If you are making any purchases through our Site, be sure to carefully review the 
                Terms of Sale outlined below, which are incorporated into and made part of these Terms and Conditions 
                and together shall constitute a single integrated agreement.
              </p>
              <p>
                We may revise our Terms and Conditions at any time, without notice to you, and such changes will 
                become effective immediately upon posting on our Site. However, if making a purchase on our Site, 
                the Terms of Sale posted on the Site at the time of purchase will govern. If you do not agree to 
                these Terms and Conditions, you are not permitted to view or use our Site for any purpose and must 
                immediately leave the Site.
              </p>
              <p>
                If you have any questions about these Terms and Conditions please contact us via email: 
                <a href="mailto:KaderBoly.1031@gmail.com" className="terms-of-service-link">KaderBoly.1031@gmail.com</a>, 
                or by phone: <a href="tel:+15053038847" className="terms-of-service-link">(505) 303-8847</a>.
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.8 }}
              className="terms-of-service-section"
            >
              <h2>Proprietary Rights</h2>
              <p>
                Kader Boly exclusively owns all rights, title and interest in and to the Site, including all data, 
                content, graphics, artwork, images, photographs, likeness, code, software and other material on, in, 
                or made available through the Site (the &quot;Site Contents&quot;), including the look, design and arrangement 
                of the Site Contents (together with the Site Contents, the &quot;Site Proprietary Content&quot;), including but 
                not limited to any copyrights, trademark rights, patent rights, moral rights and other intellectual 
                property and rights therein.
              </p>
              <p>
                Under no circumstances will you have any rights in or to the Site or the Site Proprietary Contents, 
                other than the right to use the Site in strict accordance with these Terms and Conditions. You agree 
                that nothing on the Site grants any right or license to use any of the Site Proprietary Contents 
                except as may be specifically set forth in these Terms and Conditions.
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 1.0 }}
              className="terms-of-service-section"
            >
              <h2>Permitted Uses</h2>
              <p>
                You may access and view the Site on your computer or other device, contact us via the contact 
                information above or through the Site, as well as purchase Kader Boly&apos;s goods or services through the Site.
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 1.2 }}
              className="terms-of-service-section"
            >
              <h2>Prohibited Uses</h2>
              <p>
                You are prohibited from, and you agree that you will not: (a) use the Site for any illegal or 
                unauthorized purposes that violate the laws of the United States or any other applicable jurisdiction; 
                (b) download, post, display, publish, copy, distribute, transmit, broadcast or create derivative 
                works from, or otherwise exploit, any of the Site Proprietary Contents; (c) alter, edit, delete, 
                remove, change the meaning or appearance of any of Site Proprietary Contents; or (d) attempt to 
                gain unauthorized access to our computer system or engage in any activity that interferes with the 
                performance of, or impairs the functionality of, the Site.
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 1.4 }}
              className="terms-of-service-section"
            >
              <h2>Disclaimer</h2>
              <p>
                Kader Boly is not responsible for, and we do not guarantee, the accuracy or completeness of any 
                Site Proprietary Content or other items contained on or through the Site. We reserve the right to 
                immediately remove or make changes to any Site Proprietary Contents for any reason in our sole discretion.
              </p>
              <p>
                WE PROVIDE THE SITE ON AN &quot;AS IS&quot; BASIS. YOUR USE OF THE SITE IS AT YOUR OWN RISK. WE DISCLAIM 
                ALL WARRANTIES OF ANY KIND, WHETHER EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE IMPLIED 
                WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE, COPYRIGHT OWNERSHIP AND/OR 
                NONINFRINGEMENT OF COPYRIGHTS OR OTHER THIRD-PARTY PROPRIETARY RIGHTS.
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 1.6 }}
              className="terms-of-service-section"
            >
              <h2>Limitation of Liability</h2>
              <p>
                IN NO EVENT, INCLUDING BUT NOT LIMITED TO WILLFUL OR NEGLIGENT ACTS, SHALL KADER BOLY OR ANY OF 
                ITS OWNERS, EMPLOYEES, CONSULTANTS, AGENTS, AFFILIATES, OR LICENSORS (COLLECTIVELY, THE &quot;PROTECTED 
                PARTIES&quot;) BE LIABLE FOR ANY DIRECT, INDIRECT, SPECIAL, INCIDENTAL, CONSEQUENTIAL, EXEMPLARY, OR 
                PUNITIVE DAMAGES OF ANY KIND WHATSOEVER, INCLUDING LOST REVENUES OR LOST PROFITS.
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 1.8 }}
              className="terms-of-service-section"
            >
              <h2>Governing Law and Venue</h2>
              <p>
                These Terms and Conditions shall be governed by the laws of the State of Georgia, without reference 
                to its conflicts of law principles. By accessing, viewing, or using the Site for any purpose 
                (including but not limited to making any purchases), and in connection with any claim arising out 
                of, or related to, these Terms and Conditions, you agree to the personal jurisdiction of the federal 
                and state courts located in or presiding over Hapeville, Georgia.
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 2.0 }}
              className="terms-of-service-section"
            >
              <h2>Terms of Sale</h2>
              <p>
                The Terms of Sale set forth below govern your purchase of any goods offered for sale through the 
                Site, including original paintings, prints, textiles, book art, pottery, or any other goods and 
                works sold on the Site (individually the &quot;Work&quot; or collectively the &quot;Works&quot;). By placing an order 
                for any Works you agree to these Terms of Sale, which shall constitute a binding agreement between 
                you and Kader Boly.
              </p>
              <p>
                All Works sold on the Site are sold on an &quot;as-is&quot; basis. You are responsible for reviewing all 
                information on the Site related to the Work before placing an order, including but not limited to 
                any information about the Work&apos;s physical condition.
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 2.2 }}
              className="terms-of-service-section"
            >
              <h2>Return Policy</h2>
              <p>
                There are limited circumstances in which we will accept returns. First, in order for us to accept 
                any returns you must notify us in writing no later than two (2) business days from the date of 
                delivery to the email address provided above. We strongly encourage you to inspect the Work immediately 
                upon receipt.
              </p>
              <p>
                Under no circumstances will we issue a refund for original paintings or other original or 
                &quot;one-of-a-kind&quot; Works. If we accept your return you will receive credit towards the purchase of 
                a new or other Work. We do not issue refunds except for prints in limited circumstances.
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
