import React from 'react'

const NepalMasterAgreementDoc = ({ partnerData, forPdf = false }) => {
  const today = new Date()
  const dayStr = String(today.getDate()).padStart(2, '0')
  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ]
  const monthStr = months[today.getMonth()]
  const fullYearStr = String(today.getFullYear())

  const partnerId = partnerData?.partner_id || '________________'
  const partnerName = partnerData?.partner_name || '_____________________________________________'
  const orgName = partnerData?.organization_name || ''
  const displaySecondParty = orgName ? `${partnerName} (${orgName})` : partnerName

  const addr1 = partnerData?.address_line1 || ''
  const addr2 = partnerData?.address_line2 ? `, ${partnerData.address_line2}` : ''
  const localAddress = (addr1 || addr2) ? `${addr1}${addr2}` : ''
  const district = partnerData?.district || '________________'
  const province = partnerData?.state || '________________'

  const Field = ({ children }) => (
    <span className="underline font-black text-blue-900 px-0.5">{children}</span>
  )

  return (
    <div
      className={forPdf ? '' : 'agreement-doc-wrapper bg-slate-900/40 p-1.5 overflow-x-hidden w-full max-w-full'}
      style={forPdf ? { padding: 0, backgroundColor: 'transparent' } : {}}
    >
      <div
        id={forPdf ? 'agreement-pdf-container' : 'agreement-doc-container'}
        className={
          forPdf
            ? 'mx-auto w-[210mm] bg-white text-slate-800 text-[10px] leading-relaxed select-text font-sans p-10 box-border'
            : 'mx-auto w-full max-w-full bg-white text-slate-800 text-[10px] leading-relaxed select-text font-sans p-5 sm:p-7 rounded-lg box-border'
        }
        style={forPdf ? { width: '210mm', margin: '0', color: '#1e293b' } : { maxWidth: '100%', margin: '0 auto', color: '#1e293b' }}
      >
        {/* Top Banner */}
        <div className="text-center border-b-2 border-red-600 pb-3 mb-4">
          <div className="text-[8.5px] font-black text-red-600 uppercase tracking-wide mb-1">
            GOVERNMENT OF NEPAL — COMMERCIAL CONTRACTUAL INSTRUMENT
            <br />
            EXECUTED UNDER THE NATIONAL CIVIL CODE, 2074 (MULUKI DEWANI SAMHITA, 2074)
          </div>
          <div className="text-sm font-black text-slate-900 tracking-wide">AIM DIGITALISE NEPAL PVT. LTD.</div>
          <div className="text-[8.5px] text-slate-600 font-bold leading-snug mt-0.5">
            Registered Office: Kathmandu Metropolitan City, Bagmati Province, Nepal
            <br />
            In Strategic Commercial Collaboration with AIM Digitalise Private Limited (Republic of India)
          </div>
        </div>

        {/* Title */}
        <div className="text-center my-3">
          <h2 className="text-sm font-black text-slate-900 uppercase tracking-wider underline">
            MASTER PARTNER AGREEMENT
          </h2>
          <p className="text-[9px] font-bold text-slate-700 italic mt-1">
            (Lifetime, Non-Exclusive Channel Partnership, Revenue Distribution, Direct &amp; Team Override Commission, and Operational Governance Deed)
          </p>
        </div>

        {/* Metadata Table */}
        <table className="w-full border-collapse border border-slate-300 text-[9.5px] my-3">
          <tbody>
            <tr>
              <td className="border border-slate-300 bg-slate-50 font-extrabold text-slate-900 p-1.5 w-1/3">Agreement Reference No.:</td>
              <td className="border border-slate-300 p-1.5">ADNP/MPA/2083-84/<Field>{partnerId}</Field></td>
            </tr>
            <tr>
              <td className="border border-slate-300 bg-slate-50 font-extrabold text-slate-900 p-1.5">Effective Date of Execution:</td>
              <td className="border border-slate-300 p-1.5">
                <Field>{dayStr}</Field> Day of <Field>{monthStr}</Field>, <Field>{fullYearStr}</Field> (____/____/208__ B.S.)
              </td>
            </tr>
            <tr>
              <td className="border border-slate-300 bg-slate-50 font-extrabold text-slate-900 p-1.5">First Party (The Company):</td>
              <td className="border border-slate-300 p-1.5">AIM Digitalise Nepal Pvt. Ltd., Kathmandu, Nepal</td>
            </tr>
            <tr>
              <td className="border border-slate-300 bg-slate-50 font-extrabold text-slate-900 p-1.5">Second Party (Master Partner):</td>
              <td className="border border-slate-300 p-1.5">Mr./Ms./M/s <Field>{displaySecondParty}</Field></td>
            </tr>
            <tr>
              <td className="border border-slate-300 bg-slate-50 font-extrabold text-slate-900 p-1.5">Governing Law &amp; Jurisdiction:</td>
              <td className="border border-slate-300 p-1.5">Laws of Nepal (Muluki Dewani Samhita, 2074 &amp; Companies Act, 2063); Courts of Kathmandu</td>
            </tr>
          </tbody>
        </table>

        <div className="space-y-2.5 text-justify">
          <p>
            THIS MASTER PARTNER COMMISSION AGREEMENT (hereinafter referred to as the <strong>&quot;Agreement&quot;</strong>) is made, entered into, and executed on this <Field>{dayStr}</Field> day of <Field>{monthStr}</Field>, <Field>{fullYearStr}</Field> A.D. (corresponding to ____/____/208__ B.S.) at Kathmandu, Nepal, by and between:
          </p>

          <p>
            <strong>1. AIM DIGITALISE NEPAL PVT. LTD.</strong>, a private limited company duly incorporated, registered, and existing under the Companies Act, 2063 (2006) of Nepal, bearing Office of the Company Registrar (OCR) Registration No. ________________ and Permanent Account Number (PAN/VAT) ________________, having its registered corporate office at ____________________________, Kathmandu Metropolitan City, Bagmati Province, Nepal, acting through its duly authorized Managing Director / Director, Mr./Ms. ____________________________ (hereinafter referred to as the <strong>&quot;First Party&quot;</strong> or <strong>&quot;Company&quot;</strong>, which expression shall, unless repugnant to the context or meaning thereof, mean and include its successors-in-interest, legal representatives, administrators, and permitted assigns);
          </p>

          <p className="text-center font-black">AND</p>

          <p>
            <strong>2. MR./MS./M/S <Field>{displaySecondParty}</Field></strong>, son/daughter/wife of Mr. ____________________________, aged ____ years, holding Nepali Citizenship Certificate No. ________________ issued from District Administration Office ________________ / Company Registration No. ________________, PAN No. ________________, permanently residing / having principal place of business at{' '}
            {localAddress ? <Field>{localAddress}</Field> : 'Ward No. ____, ________________ Municipality/Metropolitan City'}, District <Field>{district}</Field>, Province <Field>{province}</Field>, Nepal, assigned with Unique Master Partner Identification Code <strong>[MP-ID: <Field>{partnerId}</Field>]</strong> (hereinafter referred to as the <strong>&quot;Second Party&quot;</strong> or <strong>&quot;Master Partner&quot;</strong>, which expression shall, unless excluded by or repugnant to the subject or context, be deemed to include his/her legal heirs, successors, executors, and permitted assigns).
          </p>

          <p>
            The First Party and the Second Party are hereinafter individually referred to as a <strong>&quot;Party&quot;</strong> and collectively as the <strong>&quot;Parties&quot;</strong>.
          </p>

          <h3 className="font-black text-slate-900 pt-1">WHEREAS (RECITALS):</h3>
          <p><strong>A.</strong> The First Party, AIM Digitalise Nepal Pvt. Ltd., is engaged in the business of providing digital transformation solutions, software platforms, IT-enabled services, digital marketing, and enterprise technology products across the territory of Nepal in strategic technological, intellectual property, and commercial collaboration with AIM Digitalise Private Limited, a corporate entity registered and existing under the laws of the Republic of India (hereinafter referred to as &quot;AIM Digitalise India&quot;);</p>
          <p><strong>B.</strong> The First Party operates a structured, multi-tier channel sales and distribution ecosystem in Nepal comprising Premium Partners, Master Partners, and Associate Partners to market, promote, solicit subscriptions/sales, and facilitate client onboarding for the Company&apos;s digital products and services;</p>
          <p><strong>C.</strong> The Second Party possesses the requisite commercial acumen, market network, leadership capability, and organizational infrastructure to act as a Master Partner, build and supervise a team of Associate Partners, and directly solicit business on behalf of the First Party;</p>
          <p><strong>D.</strong> The Second Party has formally applied for appointment as a Master Partner, agreed to remit the non-refundable onboarding and processing fee of NPR 28,000/- (Nepali Rupees Twenty-Eight Thousand Only) plus applicable statutory taxes (VAT), and accepted the Company&apos;s operational policies, commission structure, and fiduciary obligations; and</p>
          <p><strong>E.</strong> Relying upon the representations, warranties, and undertakings furnished by the Second Party, the First Party has agreed to appoint under the premium partner (B.B.C MULTI SERVICE PVT. LTD.) to Second Party as a Life-time, Non-Exclusive Master Partner subject to the terms, conditions, covenants, and statutory compliance requirements set forth in this Agreement.</p>

          <p className="font-bold">
            NOW, THEREFORE, IN CONSIDERATION OF THE MUTUAL COVENANTS, PROMISES, FINANCIAL TERMS, AND OBLIGATIONS HEREINAFTER CONTAINED, AND INTENDING TO BE LEGALLY BOUND UNDER THE LAWS OF NEPAL, THE PARTIES HEREBY AGREE AS FOLLOWS:
          </p>

          <h3 className="font-black text-slate-900 uppercase border-b border-slate-300 pb-0.5 pt-2">ARTICLE I: DEFINITIONS AND INTERPRETATION</h3>
          <p><strong>1.1 Definitions:</strong> In this Agreement, unless the context otherwise requires, the following capitalized terms shall have the meanings assigned to them below:</p>
          <ul className="list-disc pl-5 space-y-1">
            <li><strong>&quot;AIM Digitalise India&quot;:</strong> means AIM Digitalise Private Limited, a company incorporated under the Companies Act, 2013 of the Republic of India, holding technology, platform, and strategic collaboration rights with the First Party.</li>
            <li><strong>&quot;Associate Partner&quot;:</strong> means an authorized field-level sales partner or independent business associate recruited, onboarded, mentored, and mapped directly under the hierarchy and team of the Master Partner within the Company&apos;s official CRM/ERP portal.</li>
            <li><strong>&quot;Board of Directors&quot;:</strong> means the duly constituted Board of Directors of AIM Digitalise Nepal Pvt. Ltd. acting in accordance with the Memorandum and Articles of Association of the Company and the Companies Act, 2063 of Nepal.</li>
            <li><strong>&quot;Collection Cycle&quot;:</strong> means the strict monthly accounting period commencing from the first (1st) calendar day of each Gregorian/Nepali operational month at 00:00 hours and ending on the last calendar day of that same month at 23:59 hours.</li>
            <li><strong>&quot;Direct Sale&quot;:</strong> means a completed client subscription, product sale, or service contract solicited, negotiated, closed, and collected directly by the Master Partner in their individual capacity, duly tagged under the Master Partner&apos;s own unique Master Partner Identification Code (MP-ID) in the Company&apos;s system.</li>
            <li><strong>&quot;Net Realized Collection&quot;:</strong> means actual cleared funds received in the official designated bank account of AIM Digitalise Nepal Pvt. Ltd. from customers during a Collection Cycle, exclusive of Value Added Tax (VAT), bank charges, bounced/dishonored instruments, refunds, or chargebacks.</li>
            <li><strong>&quot;Premium Partner&quot;:</strong> means a senior tier strategic channel partner appointed by the Board of Directors overseeing regional or cluster-level operations within Nepal.</li>
            <li><strong>&quot;Processing Fee&quot;:</strong> means the one-time mandatory onboarding, administrative, portal activation, and documentation fee of NPR 28,000/- (Nepali Rupees Twenty-Eight Thousand Only) plus applicable taxes payable by the Master Partner upon execution of this Agreement.</li>
            <li><strong>&quot;Reference Bonus &amp; Refreshment Deductions&quot;:</strong> means any approved client/intermediary referral bonus, promotional incentive, or documented sales-closure refreshment and client-hospitality expenditure incurred specifically to complete a respective sales transaction, which must be cleared prior to computing net commissionable realization.</li>
          </ul>
          <p><strong>1.2 Rules of Interpretation:</strong> In this Agreement: (a) references to statutes or statutory provisions under the laws of Nepal (including the Muluki Dewani Samhita, 2074, Income Tax Act, 2058, Value Added Tax Act, 2052, and Electronic Transactions Act, 2063) shall include any amendments, re-enactments, or subordinate regulations thereof; (b) headings are for convenience only and shall not affect interpretation; and (c) words importing the singular include the plural and vice versa.</p>

          <h3 className="font-black text-slate-900 uppercase border-b border-slate-300 pb-0.5 pt-2">ARTICLE II: APPOINTMENT, NATURE OF PARTNERSHIP, AND PROCESSING FEE</h3>
          <p><strong>2.1 Appointment as Master Partner:</strong> Subject to the terms and conditions of this Agreement, the First Party hereby appoints the Second Party as an authorized Master Partner for marketing, promoting, and facilitating sales of the Company&apos;s digital products and services within Nepal, and the Second Party hereby accepts such appointment.</p>
          <p><strong>2.2 Lifetime Tenure Subject to Policy Compliance:</strong> The partnership granted under this Agreement shall be a Lifetime Partnership, remaining in full force and effect continuously without requiring periodic renewal fees, provided always that the Master Partner strictly adheres to all Company policies, ethical standards, statutory laws of Nepal, and the roles and responsibilities stipulated under Article VI and Article XI of this Agreement.</p>
          <p><strong>2.3 Non-Exclusive Relationship:</strong> This appointment is strictly non-exclusive. The First Party reserves the unrestricted right to appoint additional Master Partners, Premium Partners, Associate Partners, direct sales employees, or institutional resellers in the same geographic territory or market segment within Nepal, and to engage in direct sales without incurring any liability or overriding compensation to the Second Party for sales not attributable to the Second Party&apos;s MP-ID or mapped team.</p>
          <p><strong>2.4 Independent Contractor Status (No Employment or Agency):</strong> The relationship between the First Party and the Second Party is strictly on a principal-to-principal, independent commercial partner basis. Nothing contained in this Agreement shall constitute or be deemed to constitute a contract of employment under the Labour Act, 2074 (2017) of Nepal, nor a statutory partnership under the Partnership Act, 2020 (1964) of Nepal, nor a joint venture. The Master Partner shall have no authority to bind the Company contractually, issue unilateral warranties, or incur debt in the name of AIM Digitalise Nepal Pvt. Ltd.</p>
          <p><strong>2.5 Mandatory Processing Fee (NPR 28,000 + Tax):</strong> Upon or prior to the execution of this Agreement, the Second Party shall pay to the First Party a mandatory, one-time Processing Fee of NPR 28,000/- (Nepali Rupees Twenty-Eight Thousand Only) plus applicable Value Added Tax (VAT) at the prevailing statutory rate of thirteen percent (13%) (totaling NPR 31,640/-, subject to statutory revision) via official banking channels into the designated bank account of AIM Digitalise Nepal Pvt. Ltd. This Processing Fee covers CRM/ERP Master Partner ID activation, compliance verification, initial training credentials, and administrative onboarding. The Processing Fee is strictly non-refundable under all circumstances once the Master Partner ID is generated.</p>

          <h3 className="font-black text-slate-900 uppercase border-b border-slate-300 pb-0.5 pt-2">ARTICLE III: CORPORATE REVENUE ALLOCATION &amp; POOL ARCHITECTURE</h3>
          <p><strong>3.1 Monthly Accounting &amp; Collection Period:</strong> All gross and net revenue collections shall be calculated strictly on a monthly basis, running from the first (1st) day of each month to the last day of that same month. Only cleared payments realized in the First Party&apos;s bank account within the respective month shall qualify for that month&apos;s revenue pool.</p>
          <p><strong>3.2 Primary Macro Revenue Split (55% India / 45% Nepal):</strong> Pursuant to the inter-company technology, platform licensing, and commercial framework between the First Party and AIM Digitalise Private Limited (India), the total monthly realized collection from the first day of the month to the last day of the month shall be bifurcated into two primary pools:</p>
          <ul className="list-disc pl-5 space-y-1">
            <li><strong>Fifty-Five Percent (55%) — Technology &amp; India Corporate Share:</strong> Fifty-five percent (55%) of the total monthly collection (calculated from the 1st day to the last day of each month) shall be allocated and remitted in favor of &quot;AIM Digitalise Private Limited&quot;, India, toward core software architecture, cloud infrastructure, intellectual property licensing, technical backend maintenance, and cross-border platform services, subject to applicable Nepal Rastra Bank (NRB) foreign exchange regulations and withholding tax compliance under Nepalese law.</li>
            <li><strong>Forty-Five Percent (45%) — Nepal Domestic Operations &amp; Channel Pool:</strong> Forty-five percent (45%) of the total monthly collection (calculated from the 1st day to the last day of each month) shall be retained in favor of &quot;AIM Digitalise Nepal Pvt. Ltd.&quot;, Nepal, constituting the domestic operational, channel commission, and management expenditure pool.</li>
          </ul>
          <p><strong>3.3 Internal Breakdown of the 45% Nepal Pool:</strong> The forty-five percent (45%) revenue pool retained in favor of AIM Digitalise Nepal Pvt. Ltd. (Nepal) is structured and earmarked across four dedicated functional allocations as detailed in the official corporate distribution schedule below:</p>

          <table className="w-full border-collapse border border-slate-300 text-[9px] my-2">
            <thead>
              <tr className="bg-slate-900 text-white">
                <th className="border border-slate-300 p-1.5 text-left">Pool / Tier Beneficiary</th>
                <th className="border border-slate-300 p-1.5 text-left">Allocation Basis</th>
                <th className="border border-slate-300 p-1.5 text-left">Share (%) of Total Collection</th>
                <th className="border border-slate-300 p-1.5 text-left">Governance &amp; Disbursement Authority</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="border border-slate-300 p-1.5 font-bold">AIM Digitalise Private Limited (India)</td>
                <td className="border border-slate-300 p-1.5">Total Monthly Collection (1st to Last Day)</td>
                <td className="border border-slate-300 p-1.5 font-bold">55.00%</td>
                <td className="border border-slate-300 p-1.5">Cross-border corporate remittance per NRB &amp; tax rules</td>
              </tr>
              <tr>
                <td className="border border-slate-300 p-1.5 font-bold">AIM Digitalise Nepal Pvt. Ltd. (Nepal Pool)</td>
                <td className="border border-slate-300 p-1.5">Total Monthly Collection (1st to Last Day)</td>
                <td className="border border-slate-300 p-1.5 font-bold">45.00%</td>
                <td className="border border-slate-300 p-1.5">Retained in Nepal for channel payouts &amp; operations</td>
              </tr>
              <tr>
                <td className="border border-slate-300 p-1.5">&#8627; Premium Partner Pool</td>
                <td className="border border-slate-300 p-1.5">4% component out of the 45% Nepal Pool</td>
                <td className="border border-slate-300 p-1.5">4.00%</td>
                <td className="border border-slate-300 p-1.5">Disbursed to eligible Premium Partner(s) per policy</td>
              </tr>
              <tr>
                <td className="border border-slate-300 p-1.5">&#8627; Master Partner Pool</td>
                <td className="border border-slate-300 p-1.5">6% component out of the 45% Nepal Pool</td>
                <td className="border border-slate-300 p-1.5">6.00%</td>
                <td className="border border-slate-300 p-1.5">Disbursed to Master Partner on team sales collection</td>
              </tr>
              <tr>
                <td className="border border-slate-300 p-1.5">&#8627; Associate Partner Pool</td>
                <td className="border border-slate-300 p-1.5">15% component out of the 45% Nepal Pool</td>
                <td className="border border-slate-300 p-1.5">15.00%</td>
                <td className="border border-slate-300 p-1.5">Disbursed to Associate Partner(s) on closed sales</td>
              </tr>
              <tr>
                <td className="border border-slate-300 p-1.5">&#8627; Total Operation &amp; Other Expenditures</td>
                <td className="border border-slate-300 p-1.5">20% component out of the 45% Nepal Pool</td>
                <td className="border border-slate-300 p-1.5">20.00%</td>
                <td className="border border-slate-300 p-1.5">Signing Authority to Premium or Master Partner as decided and approved by Board of Directors</td>
              </tr>
            </tbody>
          </table>

          <p><strong>3.4 Governance of the 20% Operational &amp; Other Expenditures Fund:</strong> The twenty percent (20%) allocation earmarked for Total Operation and Other Expenditures out of the forty-five percent (45%) Nepal pool shall be managed under strict corporate oversight. The Board of Directors of AIM Digitalise Nepal Pvt. Ltd. shall exclusively determine and resolve whether such operational fund (or specific tranches thereof) shall be handed over to the designated Premium Partner or to the Master Partner based on regional operational responsibility, office infrastructure, staffing, and approved budget utilization. Any Partner receiving operational funds must maintain auditable vouchers and tax-compliant bills.</p>

          <h3 className="font-black text-slate-900 uppercase border-b border-slate-300 pb-0.5 pt-2">ARTICLE IV: MASTER PARTNER COMMISSION ENTITLEMENT &amp; COMPUTATION</h3>
          <p><strong>4.1 Dual Commission Structure:</strong> The Second Party (Master Partner) shall be entitled to earn commission under two distinct operational categories—(a) Team Override Commission on sales generated by Associate Partners under their hierarchy, and (b) Direct Personal Sales Commission on sales closed directly by the Master Partner—subject strictly to the deduction and clearance rules set forth below.</p>
          <p><strong>4.2 Team Override Commission — Six Percent (6%):</strong> The Master Partner shall be entitled to a commission of six percent (6%) on the total monthly collection realized from sales completed under their supervised team of Associate Partners (running from the 1st day to the last day of the month), calculated strictly after the deduction and clearance of any applicable Reference Bonus and any refreshment or sales-closure expenditures incurred to complete the respective sales process.</p>
          <p><strong>4.3 Direct Sales Commission — Twenty-One Percent (21%):</strong> Where a sale is solicited, negotiated, and completed directly by the Master Partner in person, duly registered and applied under the Master Partner&apos;s own unique Master Partner ID (MP-ID), and the full customer payment collection is completed and realized by the Master Partner himself/herself, the Master Partner shall be entitled to an aggregated commission of twenty-one percent (21%) (comprising the 15% Associate Partner direct sales component plus the 6% Master Partner component out of the 45% Nepal pool), calculated strictly after the deduction and clearance of any applicable Reference Bonus and any refreshment or sales-closure expenditures incurred to complete the respective sales process.</p>

          <table className="w-full border-collapse border border-slate-300 text-[9px] my-2">
            <thead>
              <tr className="bg-slate-900 text-white">
                <th className="border border-slate-300 p-1.5 text-left">Sales Channel Category</th>
                <th className="border border-slate-300 p-1.5 text-left">ID Tagging &amp; Collection Condition</th>
                <th className="border border-slate-300 p-1.5 text-left">Pre-Calculation Deductions</th>
                <th className="border border-slate-300 p-1.5 text-left">Master Partner Commission Rate</th>
                <th className="border border-slate-300 p-1.5 text-left">Net Commissionable Base</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="border border-slate-300 p-1.5 font-bold">Team Sales (Associate Partner Hierarchy)</td>
                <td className="border border-slate-300 p-1.5">Closed by mapped Associate Partner under Master Partner&apos;s team; funds realized in Company account</td>
                <td className="border border-slate-300 p-1.5">Clearance of Reference Bonus + Refreshment / Sales-closure expenses</td>
                <td className="border border-slate-300 p-1.5 font-bold">6.00%</td>
                <td className="border border-slate-300 p-1.5">Net Realized Team Collection post-deductions</td>
              </tr>
              <tr>
                <td className="border border-slate-300 p-1.5 font-bold">Direct Personal Sales (Self-Closed)</td>
                <td className="border border-slate-300 p-1.5">Completed directly by Master Partner, applied with own MP-ID, and collection completed by himself/herself</td>
                <td className="border border-slate-300 p-1.5">Clearance of Reference Bonus + Refreshment / Sales-closure expenses</td>
                <td className="border border-slate-300 p-1.5 font-bold">21.00%</td>
                <td className="border border-slate-300 p-1.5">Net Realized Direct Collection post-deductions</td>
              </tr>
            </tbody>
          </table>

          <p><strong>4.4 Mandatory Clearance of Reference Bonus and Refreshment Expenditures:</strong> Both Parties expressly agree that no commission (neither the 6% team commission nor the 21% direct commission) shall be computed on gross unadjusted receipts where deal-specific incentives or closure costs exist. Before applying the 6% or 21% rate, the Company&apos;s Finance Department shall deduct and clear: (a) any approved Reference Bonus payable to a third-party referrer or introducer for that transaction, and (b) any actual, pre-authorized refreshment, client meeting, or sales-process completion expenditures incurred to close that specific sale. Only the net balance remaining after such clearance shall form the commissionable base.</p>
          <p><strong>4.5 Illustrative Mathematical Computation Formula:</strong> For absolute clarity and avoidance of dispute, monthly commission payable to the Master Partner shall be determined by the following formula:</p>
          <div className="bg-slate-50 border border-slate-300 border-l-4 border-l-blue-900 p-2 text-[9.5px] space-y-1">
            <div>&bull; <strong>Net Commissionable Collection (NCC)</strong> = [Cleared Customer Collection (excl. VAT)] &minus; [Approved Reference Bonus] &minus; [Verified Sales Refreshment &amp; Closure Expenditures]</div>
            <div>&bull; <strong>Monthly Master Partner Payout</strong> = (0.06 &times; NCC_Team) + (0.21 &times; NCC_Direct) &minus; [Applicable Statutory TDS under Nepal Income Tax Act, 2058].</div>
          </div>

          <h3 className="font-black text-slate-900 uppercase border-b border-slate-300 pb-0.5 pt-2">ARTICLE V: BILLING, PAYOUT TIMELINE, AND NEPAL TAX COMPLIANCE</h3>
          <p><strong>5.1 Centralized Collection &amp; Prohibition of Cash Retention:</strong> All customer payments, subscription fees, and service charges must be deposited directly into the official corporate bank account of AIM Digitalise Nepal Pvt. Ltd. or collected through Company-authorized digital payment gateways. Even where the Master Partner facilitates collection on a Direct Sale, the Master Partner shall ensure immediate deposit/remittance of 100% of customer funds to the Company&apos;s designated account and shall never unilaterally deduct commissions or expenses from customer receipts.</p>
          <p><strong>5.2 Monthly Reconciliation &amp; Payout Schedule:</strong> Within five (5) working days following the close of each monthly Collection Cycle (i.e., after the last day of the month), the Company&apos;s Accounts Department shall generate an itemized Monthly Commission &amp; Deduction Statement reflecting total collections, MP-ID direct sales, Associate Partner team sales, Reference Bonus clearances, refreshment expense adjustments, and net payable commission. Approved payouts shall be disbursed via A/C Payee cheque or electronic bank transfer (ConnectIPS / RTGS / NEFT) to the Master Partner&apos;s registered bank account between the 7th and 12th day of the succeeding month.</p>
          <p><strong>5.3 Tax Deduction at Source (TDS) &amp; PAN/VAT Compliance:</strong> All commission disbursements, bonuses, and operational handovers under this Agreement shall be subject to mandatory Tax Deduction at Source (TDS) in strict accordance with the Income Tax Act, 2058 (2002) and prevailing Finance Act of the Government of Nepal (currently 15% TDS on commission/service fees for natural persons/non-VAT entities, or 1.5% TDS where the Master Partner is a VAT-registered entity issuing a valid tax invoice). The Master Partner must maintain a valid Permanent Account Number (PAN) or VAT Registration Certificate issued by the Inland Revenue Department (IRD) of Nepal and submit compliant invoices prior to disbursement.</p>
          <p><strong>5.4 Clawback &amp; Adjustment for Refunds or Dishonored Payments:</strong> If any customer payment is subsequently reversed, refunded due to misrepresentation, or dishonored (cheque bounce under the Negotiable Instruments Act, 2034 of Nepal), any commission previously credited or paid to the Master Partner in respect of such collection shall be immediately clawed back and offset against future commissions or refunded by the Master Partner within seven (7) days of written demand.</p>

          <h3 className="font-black text-slate-900 uppercase border-b border-slate-300 pb-0.5 pt-2">ARTICLE VI: ROLES, RESPONSIBILITIES, AND OPERATIONAL GOVERNANCE</h3>
          <p><strong>6.1 Core Duties &amp; Responsibilities of the Master Partner:</strong> Throughout the lifetime tenure of this Agreement, the Second Party shall diligently perform the following obligations in accordance with Company policy:</p>
          <ul className="list-disc pl-5 space-y-1">
            <li><strong>Team Recruitment &amp; Mentorship:</strong> Identify, recruit, onboard, train, and supervise competent Associate Partners in accordance with the eligibility criteria prescribed by the First Party, ensuring accurate hierarchical mapping in the Company&apos;s CRM system.</li>
            <li><strong>Direct Business Development:</strong> Actively prospect, pitch, demonstrate, and close Direct Sales using their assigned Master Partner ID (MP-ID) while maintaining high standards of client satisfaction and post-sale coordination.</li>
            <li><strong>Expense &amp; Voucher Discipline:</strong> Ensure that any Reference Bonus or sales-process refreshment expenditure claimed against a transaction is pre-approved in writing/portal by the competent authority and supported by genuine, verifiable bills/receipts.</li>
            <li><strong>Compliance with Company Policies:</strong> Strictly adhere to the Company&apos;s official pricing sheets, product brochures, brand guidelines, code of conduct, and periodic operational circulars issued by the Board of Directors.</li>
            <li><strong>Governance of Board-Allocated Operational Funds:</strong> Where the Board of Directors decides to hand over the 20% Operational &amp; Other Expenditures fund (out of the 45% Nepal pool) to the Master Partner, the Master Partner shall utilize such funds solely for legitimate regional office operations, salary, team training, marketing activations, and administrative expenses, submitting monthly audited expenditure statements to the Company. Unutilized amount will be returned to company account AIM Digitalise Nepal Pvt. Ltd.</li>
          </ul>
          <p><strong>6.2 Obligations of the First Party (AIM Digitalise Nepal Pvt. Ltd.):</strong> The First Party shall: (a) issue an active Master Partner ID (MP-ID) and CRM dashboard access upon realization of the NPR 28,000 + tax Processing Fee; (b) provide product training, marketing collateral, and technical pre-sales support; (c) ensure transparent monthly accounting of the 1st-to-last-day Collection Cycle; and (d) disburse verified commissions timely after statutory TDS compliance.</p>

          <h3 className="font-black text-slate-900 uppercase border-b border-slate-300 pb-0.5 pt-2">ARTICLE VII: INTELLECTUAL PROPERTY, BRANDING, AND DATA PROTECTION</h3>
          <p><strong>7.1 Ownership of Intellectual Property:</strong> All software, source code, SaaS platforms, mobile applications, trademarks, trade names, logos, domain names, training manuals, and proprietary methodologies belong exclusively to AIM Digitalise Nepal Pvt. Ltd. and/or AIM Digitalise Private Limited (India). Nothing in this Agreement transfers any intellectual property ownership to the Master Partner.</p>
          <p><strong>7.2 Limited Marketing License:</strong> The First Party grants the Second Party a revocable, non-exclusive, non-transferable license during the subsistence of this Agreement to use the official name and approved promotional materials of &quot;AIM Digitalise Nepal Pvt. Ltd.&quot; strictly for soliciting legitimate business. The Master Partner shall not register any business name, domain, or social media handle containing &quot;AIM Digitalise&quot; without prior written consent of the Board of Directors.</p>
          <p><strong>7.3 Data Privacy &amp; Electronic Transactions Compliance:</strong> The Master Partner shall collect, handle, and transmit client personal and corporate data strictly in compliance with the Privacy Act, 2075 (2018) and the Electronic Transactions Act, 2063 (2008) of Nepal, and shall immediately report any suspected data breach or unauthorized access.</p>

          <h3 className="font-black text-slate-900 uppercase border-b border-slate-300 pb-0.5 pt-2">ARTICLE VIII: CONFIDENTIALITY, NON-SOLICITATION, AND NON-CIRCUMVENTION</h3>
          <p><strong>8.1 Confidential Information:</strong> The Second Party shall maintain strict confidentiality regarding all non-public information, including the 55%/45% Nepal-India corporate revenue split, internal commission algorithms, customer databases, pricing margins, software architecture, and business strategies. This obligation shall survive the termination of this Agreement for a period of five (5) years.</p>
          <p><strong>8.2 Non-Circumvention of AIM Digitalise India &amp; Nepal:</strong> The Second Party covenants not to directly or indirectly bypass, circumvent, or approach AIM Digitalise Private Limited (India), the First Party&apos;s technology vendors, or the First Party&apos;s existing clients to negotiate independent commercial arrangements, side-agreements, or competing services.</p>
          <p><strong>8.3 Non-Solicitation of Channel Partners:</strong> During the term of this Agreement and for twenty-four (24) months following termination for any reason, the Second Party shall not induce, poach, or solicit any Premium Partner, Master Partner, Associate Partner, or employee of AIM Digitalise Nepal Pvt. Ltd. to leave the Company or join a competing enterprise.</p>

          <h3 className="font-black text-slate-900 uppercase border-b border-slate-300 pb-0.5 pt-2">ARTICLE IX: REPRESENTATIONS, WARRANTIES, AND INDEMNIFICATION</h3>
          <p><strong>9.1 Mutual Representations &amp; Warranties:</strong> Each Party represents and warrants that: (a) it has full legal capacity, corporate authority, and competency under the Muluki Dewani Samhita, 2074 of Nepal to execute and perform this Agreement; (b) the execution of this Agreement does not violate any existing court order, statutory prohibition, or third-party contract; and (c) all KYC, citizenship, corporate registration, and tax credentials furnished are true, accurate, and authentic.</p>
          <p><strong>9.2 Indemnification:</strong> The Second Party agrees to indemnify, defend, and hold harmless AIM Digitalise Nepal Pvt. Ltd., its Board of Directors, officers, and AIM Digitalise Private Limited (India) from and against any claims, losses, tax penalties, regulatory fines, or damages arising out of: (a) unauthorized representations or false promises made by the Master Partner or their Associate Partners to clients; (b) misappropriation of customer collections or operational funds; or (c) breach of any law of Nepal or clause of this Agreement.</p>

          <h3 className="font-black text-slate-900 uppercase border-b border-slate-300 pb-0.5 pt-2">ARTICLE X: LIFETIME TENURE, SUSPENSION, AND TERMINATION FOR CAUSE</h3>
          <p><strong>10.1 Continuity of Lifetime Partnership:</strong> Subject to Clause 2.2, this Agreement establishes a lifetime partnership commitment and shall not expire by mere passage of time, provided the Master Partner upholds Company policies and ethical conduct.</p>
          <p><strong>10.2 Termination for Cause by the First Party:</strong> Notwithstanding the lifetime nature of the appointment, the First Party may immediately suspend the Master Partner&apos;s ID or terminate this Agreement by written notice upon the occurrence of any of the following events of default:</p>
          <ul className="list-disc pl-5 space-y-1">
            <li><strong>Financial Misconduct:</strong> Withholding, diverting, or failing to deposit customer collections into the Company&apos;s designated bank account, or submitting fabricated Reference Bonus or refreshment bills.</li>
            <li><strong>Policy &amp; Code Violation:</strong> Persistent violation of Company policies, misrepresentation of product capabilities, unauthorized discounting, or failure to fulfill core Master Partner duties after a 15-day written cure notice.</li>
            <li><strong>Criminal Conviction or Insolvency:</strong> Conviction of the Master Partner for any offense involving moral turpitude, fraud, banking offense, or cybercrime under the laws of Nepal, or adjudication of insolvency.</li>
            <li><strong>Breach of Non-Circumvention:</strong> Any attempt to circumvent the Company to deal directly with AIM Digitalise India or poach Company personnel/partners.</li>
          </ul>
          <p><strong>10.3 Voluntary Resignation by Master Partner:</strong> The Second Party may voluntarily resign from the position of Master Partner by serving at least thirty (30) days&apos; prior written notice to the Board of Directors and completing a full handover of all active client files, Associate Partner records, and unutilized operational funds.</p>
          <p><strong>10.4 Consequences of Termination:</strong> Upon termination: (a) the Master Partner&apos;s MP-ID shall be deactivated; (b) any Associate Partners under the Master Partner&apos;s hierarchy shall be re-mapped directly under the Company or a designated Premium Partner as decided by the Board of Directors; (c) undisputed accrued commissions up to the date of termination (less deductions, clawbacks, and TDS) shall be settled within thirty (30) days; and (d) the NPR 28,000 + tax Processing Fee shall remain strictly non-refundable.</p>

          <h3 className="font-black text-slate-900 uppercase border-b border-slate-300 pb-0.5 pt-2">ARTICLE XI: DISPUTE RESOLUTION, GOVERNING LAW, AND GENERAL PROVISIONS</h3>
          <p><strong>11.1 Governing Law:</strong> This Agreement, its validity, construction, performance, and enforcement shall be governed exclusively by the prevailing laws of Nepal, including the National Civil Code, 2074 (Muluki Dewani Samhita, 2074), the Companies Act, 2063 (2006), and applicable tax and financial statutes.</p>
          <p><strong>11.2 Amicable Settlement &amp; Arbitration:</strong> Any dispute, controversy, or claim arising out of or relating to this Agreement shall first be resolved amicably through mutual consultation between the Parties within thirty (30) days. Failing amicable resolution, the dispute shall be referred to arbitration in Kathmandu, Nepal, conducted in accordance with the Arbitration Act, 2055 (1999) of Nepal by a sole arbitrator appointed mutually by the Parties (or failing agreement, by the High Court Patan). The language of arbitration shall be English/Nepali, and the arbitral award shall be final and binding. Subject to arbitration, the courts situated in Kathmandu, Nepal shall have exclusive jurisdiction.</p>
          <p><strong>11.3 Force Majeure:</strong> Neither Party shall be liable for delay or failure in performance resulting from events beyond reasonable control, including natural disasters (earthquakes, floods, landslides), epidemics, war, civil unrest, nationwide strikes/bandhs, or government/NRB regulatory embargoes, provided written notice is given within seven (7) days.</p>
          <p><strong>11.4 Amendments &amp; Severability:</strong> No modification or amendment to this Agreement shall be valid unless executed in writing and signed by the authorized representative of AIM Digitalise Nepal Pvt. Ltd. (pursuant to a Board resolution) and the Second Party. If any provision of this Agreement is held invalid under Nepalese law, the remaining provisions shall continue in full force and effect.</p>
          <p><strong>11.5 Entire Agreement &amp; Counterparts:</strong> This Agreement, together with the Schedules annexed hereto, constitutes the entire understanding between the Parties and supersedes all prior oral or written negotiations. This Agreement is executed in two (2) original counterparts, one retained by each Party, both of which shall constitute one and the same legal instrument.</p>

          <h3 className="font-black text-slate-900 uppercase border-b border-slate-300 pb-0.5 pt-2">ARTICLE SCHEDULE A: OFFICIAL COMMISSION &amp; EXPENDITURE GOVERNANCE SUMMARY</h3>
          <p>This Schedule forms an integral and binding part of the Master Partner Channel &amp; Commission Agreement executed between AIM Digitalise Nepal Pvt. Ltd. and the Master Partner:</p>

          <table className="w-full border-collapse border border-slate-300 text-[9px] my-2">
            <thead>
              <tr className="bg-slate-900 text-white">
                <th className="border border-slate-300 p-1.5 text-left">Parameter / Clause Reference</th>
                <th className="border border-slate-300 p-1.5 text-left">Official Policy Specification</th>
                <th className="border border-slate-300 p-1.5 text-left">Applicable Conditions &amp; Remarks</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="border border-slate-300 p-1.5 font-bold">First Party Entity</td>
                <td className="border border-slate-300 p-1.5">AIM Digitalise Nepal Pvt. Ltd. (Nepal)</td>
                <td className="border border-slate-300 p-1.5">Incorporated under Companies Act, 2063 of Nepal</td>
              </tr>
              <tr>
                <td className="border border-slate-300 p-1.5 font-bold">Collaborating India Entity</td>
                <td className="border border-slate-300 p-1.5">AIM Digitalise Private Limited (India)</td>
                <td className="border border-slate-300 p-1.5">Entitled to 55% of total monthly collection</td>
              </tr>
              <tr>
                <td className="border border-slate-300 p-1.5 font-bold">Partnership Tenure &amp; Scope</td>
                <td className="border border-slate-300 p-1.5">Lifetime, Non-Exclusive Partnership</td>
                <td className="border border-slate-300 p-1.5">Subject to Company policy &amp; role compliance</td>
              </tr>
              <tr>
                <td className="border border-slate-300 p-1.5 font-bold">Master Partner Processing Fee</td>
                <td className="border border-slate-300 p-1.5">NPR 28,000/- + Applicable VAT/Tax</td>
                <td className="border border-slate-300 p-1.5">One-time mandatory onboarding fee; non-refundable</td>
              </tr>
              <tr>
                <td className="border border-slate-300 p-1.5 font-bold">Monthly Collection Window</td>
                <td className="border border-slate-300 p-1.5">1st Day to Last Day of Every Month</td>
                <td className="border border-slate-300 p-1.5">Calculated strictly on cleared bank realizations</td>
              </tr>
              <tr>
                <td className="border border-slate-300 p-1.5 font-bold">Macro Revenue Split</td>
                <td className="border border-slate-300 p-1.5">55% India Entity &nbsp;|&nbsp; 45% Nepal Entity</td>
                <td className="border border-slate-300 p-1.5">Applied on total monthly collection</td>
              </tr>
              <tr>
                <td className="border border-slate-300 p-1.5 font-bold">45% Nepal Pool Breakdown</td>
                <td className="border border-slate-300 p-1.5">
                  &bull; Premium Partner: 4%<br />
                  &bull; Master Partner: 6%<br />
                  &bull; Associate Partner: 15%<br />
                  &bull; Total Operation &amp; Other Exp.: 20%
                </td>
                <td className="border border-slate-300 p-1.5">Total = 45% of total monthly collection in favor of AIM Digitalise Nepal Pvt. Ltd.</td>
              </tr>
              <tr>
                <td className="border border-slate-300 p-1.5 font-bold">20% Operational Fund Control</td>
                <td className="border border-slate-300 p-1.5">Handed over to Premium Partner or Master Partner</td>
                <td className="border border-slate-300 p-1.5">Determined exclusively by Board of Directors</td>
              </tr>
              <tr>
                <td className="border border-slate-300 p-1.5 font-bold">Master Partner Commission</td>
                <td className="border border-slate-300 p-1.5">
                  &bull; Team Sales (Associate Partner): 6%<br />
                  &bull; Direct Sales (Own MP-ID &amp; Self-Collection): 21%
                </td>
                <td className="border border-slate-300 p-1.5">Calculated strictly AFTER clearance of Reference Bonus &amp; sales refreshment expenditures</td>
              </tr>
            </tbody>
          </table>

          <p>
            <strong>IN WITNESS WHEREOF</strong>, the Parties hereto have set and subscribed their respective hands, signatures, and official corporate seals on this Agreement on the day, month, and year first written above at Kathmandu, Nepal, in the presence of the following attesting witnesses:
          </p>

          <table className="w-full border-collapse border border-slate-300 text-[9.5px] my-3">
            <thead>
              <tr className="bg-slate-100 text-slate-900">
                <th className="border border-slate-300 p-1.5 text-left w-1/2">FOR AND ON BEHALF OF THE FIRST PARTY</th>
                <th className="border border-slate-300 p-1.5 text-left w-1/2">FOR AND ON BEHALF OF THE SECOND PARTY</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="border border-slate-300 p-2 align-top leading-relaxed">
                  <strong>AIM DIGITALISE NEPAL PVT. LTD.</strong>
                  <div className="mt-6 border-t border-slate-700 pt-1 font-bold text-[9px]">Authorized Signatory &amp; Company Seal</div>
                  Name: <Field>Sabyasachi Pal</Field><br />
                  Designation: <Field>Managing Director</Field><br />
                  Citizenship / Passport No.: ________________<br />
                  Date: ____/____/208__ B.S.
                </td>
                <td className="border border-slate-300 p-2 align-top leading-relaxed">
                  <strong>MASTER PARTNER (SECOND PARTY)</strong>
                  <div className="mt-6 border-t border-slate-700 pt-1 font-bold text-[9px]">Signature &amp; Thumbprint (Left / Right)</div>
                  Name: <Field>{partnerName}</Field><br />
                  Master Partner ID (MP-ID): <Field>{partnerId}</Field><br />
                  Citizenship / PAN No.: ____________________<br />
                  Date: ____/____/208__ B.S.
                </td>
              </tr>
            </tbody>
          </table>

          <table className="w-full border-collapse border border-slate-300 text-[9.5px] my-3">
            <thead>
              <tr className="bg-slate-100 text-slate-900">
                <th className="border border-slate-300 p-1.5 text-left w-1/2">ATTESTING WITNESS NO. 1</th>
                <th className="border border-slate-300 p-1.5 text-left w-1/2">ATTESTING WITNESS NO. 2</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="border border-slate-300 p-2 align-top leading-relaxed">
                  <div className="mt-5 border-t border-slate-700 pt-1 font-bold text-[9px]">Signature</div>
                  Full Name: <Field>Shyamal Kumar Datta</Field><br />
                  Address: _________________________________<br />
                  Citizenship No.: __________________________<br />
                  Contact No.: _____________________________
                </td>
                <td className="border border-slate-300 p-2 align-top leading-relaxed">
                  <div className="mt-5 border-t border-slate-700 pt-1 font-bold text-[9px]">Signature</div>
                  Full Name: _______________________________<br />
                  Address: _________________________________<br />
                  Citizenship No.: __________________________<br />
                  Contact No.: _____________________________
                </td>
              </tr>
            </tbody>
          </table>

          <div className="mt-4 pt-2 border-t border-slate-300 flex justify-between text-[8.5px] font-bold text-slate-500">
            <span>MASTER PARTNER AGREEMENT | AIM DIGITALISE NEPAL PVT. LTD.</span>
            <span>CONFIDENTIAL &amp; LEGALLY BINDING</span>
          </div>
        </div>
      </div>
    </div>
  )
}

export default NepalMasterAgreementDoc

