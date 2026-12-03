import type {
  DispatchStrategyPreset,
  DisqualificationBlock,
  DisqualificationReasonCode,
  KeyLocation,
  ScoreReason,
} from './shared/types';
import { formatMinutes } from './shared/travelMatrix';

export type Lang = 'en' | 'fi';

export type TranslationParams = Record<string, string | number>;

export const en = {
  'app.title': 'Kotova Dispatch',
  'app.subtitle': 'Helsinki & Espoo',
  'app.languageLabel': 'Language',
  'app.langEn': 'EN',
  'app.langFi': 'FI',
  'app.themeLabel': 'Theme',
  'app.themeLight': 'Light',
  'app.themeDark': 'Dark',
  'app.switchToDark': 'Switch to Dark mode',
  'app.switchToLight': 'Switch to Light mode',

  'nav.shiftBriefing': 'Briefing & PDF',
  'nav.newShift': 'New Shift',
  'nav.resetDemo': 'Reset',
  'nav.autoCoverAll': 'Auto-Cover All',

  'kpi.totalShifts': 'Total Shifts',
  'kpi.needsCover': 'Needs Cover',
  'kpi.activeWorkforce': 'Active Workforce',
  'kpi.dailyCapTarget': '7.5h daily cap',
  'kpi.coveredShort': 'Covered {count}/{total}',
  'kpi.openShort': 'Open {count}',

  'cleaner.available': 'Available',
  'cleaner.sick': 'Sick',
  'cleaner.markSick': 'Mark Sick',
  'cleaner.markAvailable': 'Mark Available',
  'cleaner.petAllergy': 'Pet allergy',
  'cleaner.hasCar': 'Has car',
  'cleaner.publicTransit': 'Public transit',
  'cleaner.allShiftsUncovered': 'All shifts moved to Needs Cover',
  'cleaner.noAssignedShifts': 'No assigned shifts',
  'cleaner.dailyHoursRatio': '{hours} / {cap}h',

  'shift.completed': 'Completed',
  'shift.inProgress': 'In Progress',
  'shift.scheduled': 'Scheduled',
  'shift.needsCover': 'Needs Cover',
  'shift.pets': 'Pets',
  'shift.carRequired': 'Car required',
  'shift.keyDetourPill': '+{minutes} min detour',
  'shift.unassignTitle': 'Move back to Needs Cover',
  'shift.deleteTitle': 'Delete shift',

  'uncovered.title': 'Needs Cover ({count})',
  'uncovered.expectedCleaner': 'Expected: {name}',
  'uncovered.newUnassigned': 'New unassigned shift',
  'uncovered.findSubstitute': 'Find Ranked Substitute',
  'uncovered.autoAssignPreview': 'Auto-Cover All',
  'uncovered.cancelShift': 'Cancel & delete shift',

  'strategy.heading': 'Dispatch Strategy',
  'strategy.weightsSummary':
    'Prox {proximity}% • Cont {continuity}% • Key {keyReadiness}% • Load {workloadBalance}%',
  'strategy.BALANCED': 'Balanced',
  'strategy.BALANCED.desc': 'Balances travel, customer familiarity, key readiness, and daily hours.',
  'strategy.FASTEST_ARRIVAL': 'Fastest Arrival',
  'strategy.FASTEST_ARRIVAL.desc': 'Prioritizes short transit and zero key-pickup detours.',
  'strategy.CUSTOMER_CONTINUITY': 'Customer Continuity',
  'strategy.CUSTOMER_CONTINUITY.desc': 'Prioritizes repeat home familiarity and balanced daily workload.',
  'strategy.CUSTOM': 'Custom',
  'strategy.customWeights': 'Custom Weights',
  'strategy.totalPercent': 'Total: {total}%',

  'scoring.proximity': 'Proximity',
  'scoring.continuity': 'Continuity',
  'scoring.keyReadiness': 'Key Readiness',
  'scoring.workloadBalance': 'Workload',
  'scoring.pointsOutOf100': '{score} / 100',
  'scoring.smsUnit': '{count} SMS',

  'keyLocation.CUSTOMER_HOME': 'Customer home / code',
  'keyLocation.OFFICE': 'Office key safe',
  'keyLocation.CLEANER': 'Assigned cleaner holds key',
  'keyLocation.badge.CUSTOMER_HOME': 'Direct access',
  'keyLocation.badge.OFFICE': 'Office key safe',
  'keyLocation.badge.CLEANER': 'Key with cleaner',

  'blockCode.CLEANER_UNAVAILABLE': 'Cleaner marked sick / unavailable',
  'blockCode.PET_ALLERGY': 'Pet allergy (pets at home)',
  'blockCode.CAR_REQUIRED': 'Car required (cleaner uses transit)',
  'blockCode.SHIFT_OVERLAP': 'Overlaps with an existing shift',
  'blockCode.TRAVEL_CONFLICT_PREV': 'Insufficient travel buffer from previous shift',
  'blockCode.TRAVEL_CONFLICT_NEXT': 'Insufficient travel buffer to next shift',
  'blockCode.KEY_DETOUR_TRAVEL_CONFLICT':
    'Office key-safe detour exceeds available travel buffer',

  'blockDetail.SHIFT_OVERLAP': 'Overlaps with shift at {start}–{end}',
  'blockDetail.TRAVEL_CONFLICT_PREV':
    'Travel conflict from {district}: needs {required} min, only {gap} min gap',
  'blockDetail.TRAVEL_CONFLICT_NEXT':
    'Travel conflict to {district}: needs {required} min, only {gap} min gap',
  'blockDetail.KEY_DETOUR_TRAVEL_CONFLICT':
    'Office key-safe detour from {district}: needs {travel} min travel + {detour} min key pickup ({required} min total), only {gap} min gap',

  'substituteModal.title': 'Select Substitute — {customer}',
  'substituteModal.recommendedCount': 'Recommended Substitutes ({count})',
  'substituteModal.noDirectSubstitutes':
    'No direct eligible substitutes available for this time window and constraints.',
  'substituteModal.bestMatch': 'Best Match',
  'substituteModal.keyDetourBadge': 'Key safe +{minutes} min',
  'substituteModal.assignAndNotify': 'Assign & Notify',
  'substituteModal.disqualifiedCount': 'Unavailable / Disqualified ({count})',
  'substituteModal.twoStepSectionTitle': '2-Step Domino Swap Options ({count})',
  'substituteModal.coversCustomer': '{cleaner} covers {customer}',
  'substituteModal.executeTwoStepSwap': 'Execute 2-Step Swap',
  'substituteModal.step1Label': 'Step 1:',
  'substituteModal.step2Label': 'Step 2:',
  'substituteModal.moveShiftLabel': 'Move {customer} ({time}, {district})',
  'substituteModal.assignShiftLabel': 'Assign {customer} ({time}, {district})',
  'substituteModal.nextWindowSectionTitle': 'Next Available Same-Day Window',
  'substituteModal.nextWindowSubtitle':
    'No cleaner is free at the original time. Earliest valid same-day slot:',
  'substituteModal.delayBadge': '+{minutes} min',
  'substituteModal.rescheduleAndAssign': 'Reschedule & Assign',
  'substituteModal.noSameDayWindow':
    'No eligible same-day reschedule window available before 18:00.',

  'autoAssignModal.title': 'Auto-Cover Confirmation Plan',
  'autoAssignModal.subtitle':
    'Review proposed assignments before updating the schedule and sending SMS alerts.',
  'autoAssignModal.directCovers': 'Direct Covers',
  'autoAssignModal.twoStepSwaps': '2-Step Swaps',
  'autoAssignModal.timeShifts': 'Time-Shifts',
  'autoAssignModal.keyDetours': 'Key Detours',
  'autoAssignModal.queuedSms': 'Queued SMS',
  'autoAssignModal.proposedAssignments': 'Proposed Assignments ({count})',
  'autoAssignModal.directBadge': 'Direct',
  'autoAssignModal.twoStepBadge': '2-Step Swap',
  'autoAssignModal.timeShiftBadge': 'Time-Shift',
  'autoAssignModal.leg1Label': 'Leg 1:',
  'autoAssignModal.leg2Label': 'Leg 2:',
  'autoAssignModal.unresolvedTitle': 'Unresolved Shifts ({count})',
  'autoAssignModal.smsPreviewTitle': 'Queued SMS Notifications ({count})',
  'autoAssignModal.noUncoveredShifts': 'All shifts are currently covered.',
  'autoAssignModal.smsFooterNote':
    '{count} outbound SMS will be logged on confirmation',
  'autoAssignModal.cancel': 'Cancel',
  'autoAssignModal.confirmApply': 'Confirm Plan',

  'createShiftModal.title': 'Create New Cleaning Shift',
  'createShiftModal.customerName': 'Customer Name',
  'createShiftModal.customerPlaceholder': 'e.g., Lindqvist Family',
  'createShiftModal.address': 'Street Address',
  'createShiftModal.addressPlaceholder': 'e.g., Vaasankatu 12',
  'createShiftModal.district': 'District',
  'createShiftModal.startTime': 'Start Time',
  'createShiftModal.endTime': 'End Time',
  'createShiftModal.assignCleaner':
    'Assign Cleaner (leave blank for Needs Cover)',
  'createShiftModal.unassignedOption': 'Unassigned (Needs Cover)',
  'createShiftModal.keyCustody': 'Key Custody',
  'createShiftModal.keyInfo': 'Access / Key Info',
  'createShiftModal.hasPets': 'Has pets',
  'createShiftModal.requiresCar': 'Requires car',
  'createShiftModal.cancel': 'Cancel',
  'createShiftModal.submit': 'Create Shift',
  'createShiftModal.errRequired': 'Customer name and address are required.',
  'createShiftModal.errEndAfterStart': 'End time must be after start time.',
  'createShiftModal.errCannotAssign': 'Cannot assign {cleaner}: {reasons}',

  'reportModal.title': 'Daily Shift Briefing',
  'reportModal.subtitle': 'Same-day coverage & key-custody summary',
  'reportModal.downloadPdf': 'Download PDF',
  'reportModal.orgHeader': 'Kotova Operations • Daily Dispatch Briefing',
  'reportModal.generatedMeta': 'Date: {date} • Generated at {time}',
  'reportModal.coveredShifts': 'Covered Shifts',
  'reportModal.executiveSummary': 'Executive Summary',
  'reportModal.coverageLog': 'Coverage & Reassignment Log',
  'reportModal.operationalRisks': 'Operational Risks & Attention Items',
  'reportModal.recommendations': 'Recommended Supervisor Actions',

  'logs.title': 'Automation & Outbound Integration Log',
  'logs.gatewayLabel': 'Simulated SMS / Webhook Gateway',
  'logs.emptyState':
    'No dispatch events yet. Mark a cleaner sick or assign a substitute to see live system and SMS logs.',
  'logs.toRecipient': 'To: {recipient}',
  'logs.channel.SMS_CLEANER': 'SMS_CLEANER',
  'logs.channel.SMS_CUSTOMER': 'SMS_CUSTOMER',
  'logs.channel.SYSTEM': 'SYSTEM',

  'sms.cleaner.newShift':
    'Hi {cleaner}, you have been assigned a new shift at {address} ({district}) {timeRange}. Access: {keyInfo}.',
  'sms.cleaner.reconfirmed':
    'Hi {cleaner}, your shift at {address} ({district}) {timeRange} has been re-confirmed on your schedule. Access: {keyInfo}.',
  'sms.cleaner.coverDirect':
    "Hi {cleaner}, you are assigned to cover {expectedCleaner}'s shift at {address} ({district}) {timeRange}. Access: {keyInfo}.",
  'sms.cleaner.coverWithOfficeKeyPickup':
    "Hi {cleaner}, you are assigned to cover {expectedCleaner}'s shift at {address} ({district}) {timeRange}. Please pick up the key from the Pitäjänmäki office key safe (+{keyDetourMinutes} min detour). Access: {keyInfo}.",
  'sms.cleaner.twoStepLeg1':
    "Hi {cleaner}, schedule swap: please take over {fromCleaner}'s shift for {customer} at {address} ({district}) {timeRange}. Access: {keyInfo}.",
  'sms.cleaner.twoStepLeg2':
    "Hi {cleaner}, thanks for freeing your slot—you are now assigned to cover {expectedCleaner}'s shift for {customer} at {address} ({district}) {timeRange}. Access: {keyInfo}.",
  'sms.cleaner.timeShiftCover':
    'Hi {cleaner}, you are assigned to cover {customer} at {address} ({district}) in the rescheduled window {newTimeRange} (+{delayMinutes} min later). Access: {keyInfo}.',
  'sms.cleaner.timeShiftCoverWithKeyPickup':
    'Hi {cleaner}, you are assigned to cover {customer} at {address} ({district}) in the rescheduled window {newTimeRange} (+{delayMinutes} min later). Please pick up the key from the Pitäjänmäki office key safe (+{keyDetourMinutes} min detour). Access: {keyInfo}.',
  'sms.customer.newShift':
    'Hi {customer}, your cleaning shift is confirmed. {newCleaner} will arrive as scheduled at {startTime}.',
  'sms.customer.substitute':
    'Hi {customer}, schedule update: {expectedCleaner} is unavailable today, so our cleaner {newCleaner} will arrive as scheduled at {startTime}.',
  'sms.customer.twoStepSwapNotice':
    'Hi {customer}, schedule adjustment: {newCleaner} will cover your cleaning today instead of {expectedCleaner}, arriving as scheduled at {startTime}.',
  'sms.customer.timeShiftCover':
    'Hi {customer}, schedule update: your cleaning originally at {originalTime} has been moved to {newTimeRange} today (+{delayMinutes} min) so {newCleaner} can cover it. Please reply if this window does not work.',
  'sms.customer.shiftCancelled':
    'Hi {customer}, unfortunately your scheduled cleaning ({timeRange}) has been cancelled. Please reply to this message to reschedule.',
  'sms.system.markedSick':
    '{cleaner} marked sick — {count} shift(s) need cover.',
  'sms.system.markedAvailable': '{cleaner} marked available.',
  'sms.system.twoStepExecuted':
    '2-step swap committed: {cleanerA} covers {shiftSb} and {cleanerB} covers {shiftSa}.',
  'sms.system.recipient': 'Shift Automation',
  'sms.system.shiftCreated':
    'New shift created for {customer} ({district}) and marked as needing cover.',
  'sms.system.shiftUnassigned':
    'Shift for {customer} ({district}) unassigned from {cleaner} — now needs cover.',
  'sms.system.shiftDeleted':
    'Shift for {customer} ({address}, {district}) was cancelled and removed from schedule.',

  'cleaner.unknown': 'Unknown',
  'cleaner.assignedCleanerFallback': 'Assigned cleaner',
  'createShiftModal.defaultKeyInfo': 'Door code 1234',
  'createShiftModal.fallbackKeyInfo': 'Customer home',

  'scoreReason.CONTINUITY_VISITS': 'Cleaned here {count}x before',
  'scoreReason.TRAVEL_FROM_PREV': '{minutes} min travel from {district}',
  'scoreReason.FIRST_SHIFT_OF_DAY': 'First shift of the day',
  'scoreReason.TRAVEL_TO_NEXT': '{minutes} min travel to {district}',
  'scoreReason.NO_FOLLOWING_CONFLICT': 'No following shift conflict',
  'scoreReason.KEY_DETOUR_REQUIRED': 'Office key-safe detour (+{minutes} min)',
  'scoreReason.DIRECT_KEY_ACCESS': 'Direct key access (0 min detour)',
  'scoreReason.EXCEEDS_DAILY_WORKLOAD': 'Exceeds 7.5h daily workload',
  'scoreReason.WORKLOAD_HEADROOM': 'Workload headroom ({hours}h / 7.5h)',

  'report.headlineUncovered':
    'Action Required: {count} Shift(s) Awaiting Substitute Coverage',
  'report.headlineAllCovered': 'All Scheduled Shifts Covered — Normal Operations',
  'report.sickSummaryActive': 'Sick leave recorded for {cleaners}.',
  'report.sickSummaryNone': 'No active sick leaves reported.',
  'report.executiveSummary':
    '{covered} of {total} shifts ({hours}h) are currently staffed across {available}/{totalCleaners} available cleaners. {sickSummary}',
  'report.noCoverageActions':
    'All active shifts remain on their initial daily schedule.',
  'report.uncoveredRiskItem':
    'Uncovered shift: {customer} in {district} ({time}) — {origin}.',
  'report.originExpected': 'previously expected {cleaner}',
  'report.originNewUnassigned': 'new unassigned shift',
  'report.noRisks': 'No uncovered shifts or staffing bottlenecks detected.',
  'report.recUncovered':
    'Run the Ranked Substitute Matcher on uncovered shifts to assign the highest-scoring eligible cleaner.',
  'report.recAllCovered':
    'Monitor in-progress morning shifts and verify afternoon key-handover instructions.',
} as const satisfies Record<string, string>;

export type TranslationKey = keyof typeof en;

export const fi: Record<TranslationKey, string> = {
  'app.title': 'Kotova Dispatch',
  'app.subtitle': 'Helsinki & Espoo',
  'app.languageLabel': 'Kieli',
  'app.langEn': 'EN',
  'app.langFi': 'FI',
  'app.themeLabel': 'Teema',
  'app.themeLight': 'Vaalea',
  'app.themeDark': 'Tumma',
  'app.switchToDark': 'Vaihda tummaan teemaan',
  'app.switchToLight': 'Vaihda vaaleaan teemaan',

  'nav.shiftBriefing': 'Vuororaportti & PDF',
  'nav.newShift': 'Uusi vuoro',
  'nav.resetDemo': 'Palauta',
  'nav.autoCoverAll': 'Paikkaa kaikki',

  'kpi.totalShifts': 'Vuoroja yhteensä',
  'kpi.needsCover': 'Vaatii sijaisen',
  'kpi.activeWorkforce': 'Työkykyinen tiimi',
  'kpi.dailyCapTarget': '7,5 h päivätavoite',
  'kpi.coveredShort': 'Miehitetty {count}/{total}',
  'kpi.openShort': 'Avoin {count}',

  'cleaner.available': 'Käytettävissä',
  'cleaner.sick': 'Sairas',
  'cleaner.markSick': 'Merkitse sairaaksi',
  'cleaner.markAvailable': 'Merkitse terveeksi',
  'cleaner.petAllergy': 'Eläinallergia',
  'cleaner.hasCar': 'Auto käytössä',
  'cleaner.publicTransit': 'Julkinen liikenne',
  'cleaner.allShiftsUncovered': 'Kaikki vuorot siirretty avoimiksi',
  'cleaner.noAssignedShifts': 'Ei varattuja vuoroja',
  'cleaner.dailyHoursRatio': '{hours} / {cap} h',

  'shift.completed': 'Valmis',
  'shift.inProgress': 'Käynnissä',
  'shift.scheduled': 'Ajastettu',
  'shift.needsCover': 'Vaatii sijaisen',
  'shift.pets': 'Lemmikkejä',
  'shift.carRequired': 'Vaatii auton',
  'shift.keyDetourPill': '+{minutes} min kiertomatka',
  'shift.unassignTitle': 'Palauta avoimeksi (Vaatii sijaisen)',
  'shift.deleteTitle': 'Poista vuoro',

  'uncovered.title': 'Vaatii sijaisen ({count})',
  'uncovered.expectedCleaner': 'Alkuperäinen: {name}',
  'uncovered.newUnassigned': 'Uusi avoin vuoro',
  'uncovered.findSubstitute': 'Etsi sopivin sijainen',
  'uncovered.autoAssignPreview': 'Paikkaa kaikki',
  'uncovered.cancelShift': 'Peruuta ja poista vuoro',

  'strategy.heading': 'Sijoitusstrategia',
  'strategy.weightsSummary':
    'Sijainti {proximity}% • Tuttuus {continuity}% • Avain {keyReadiness}% • Kuorma {workloadBalance}%',
  'strategy.BALANCED': 'Tasapainoinen',
  'strategy.BALANCED.desc':
    'Tasapainottaa matka-ajan, asiakastuttuuden, avainvalmiuden ja työtunnit.',
  'strategy.FASTEST_ARRIVAL': 'Nopein saapuminen',
  'strategy.FASTEST_ARRIVAL.desc':
    'Priorisoi lyhyen matkan ja kohteet ilman toimiston avainnoutoa.',
  'strategy.CUSTOMER_CONTINUITY': 'Asiakassuhde edellä',
  'strategy.CUSTOMER_CONTINUITY.desc':
    'Priorisoi tutun siivoojan ja tasaisen päiväkuorman.',
  'strategy.CUSTOM': 'Mukautettu',
  'strategy.customWeights': 'Mukautetut painot',
  'strategy.totalPercent': 'Yhteensä: {total}%',

  'scoring.proximity': 'Sijainti',
  'scoring.continuity': 'Tuttuus',
  'scoring.keyReadiness': 'Avainvalmius',
  'scoring.workloadBalance': 'Kuormitus',
  'scoring.pointsOutOf100': '{score} / 100',
  'scoring.smsUnit': '{count} SMS',

  'keyLocation.CUSTOMER_HOME': 'Asiakas kotona / ovikoodi',
  'keyLocation.OFFICE': 'Toimiston avainkaappi',
  'keyLocation.CLEANER': 'Siivoojan hallussa',
  'keyLocation.badge.CUSTOMER_HOME': 'Suora pääsy',
  'keyLocation.badge.OFFICE': 'Avain toimistolta',
  'keyLocation.badge.CLEANER': 'Avain siivoojalla',

  'blockCode.CLEANER_UNAVAILABLE': 'Siivooja merkitty sairaaksi / poissa',
  'blockCode.PET_ALLERGY': 'Eläinallergia (lemmikkejä kohteessa)',
  'blockCode.CAR_REQUIRED': 'Auto vaaditaan (siivoojalla ei autoa)',
  'blockCode.SHIFT_OVERLAP': 'Päällekkäisyys toisen vuoron kanssa',
  'blockCode.TRAVEL_CONFLICT_PREV':
    'Riittämätön siirtymäaika edellisestä vuorosta',
  'blockCode.TRAVEL_CONFLICT_NEXT':
    'Riittämätön siirtymäaika seuraavaan vuoroon',
  'blockCode.KEY_DETOUR_TRAVEL_CONFLICT':
    'Toimiston avainnouto ylittää käytettävissä olevan siirtymäajan',

  'blockDetail.SHIFT_OVERLAP': 'Päällekkäinen vuoro klo {start}–{end}',
  'blockDetail.TRAVEL_CONFLICT_PREV':
    'Matkaristiriita alueelta {district}: tarvitaan {required} min, aikaa vain {gap} min',
  'blockDetail.TRAVEL_CONFLICT_NEXT':
    'Matkaristiriita alueelle {district}: tarvitaan {required} min, aikaa vain {gap} min',
  'blockDetail.KEY_DETOUR_TRAVEL_CONFLICT':
    'Avainnouto alueelta {district}: matka {travel} min + avainnouto {detour} min (yht. {required} min), aikaa vain {gap} min',

  'substituteModal.title': 'Valitse sijainen — {customer}',
  'substituteModal.recommendedCount': 'Suositellut sijaiset ({count})',
  'substituteModal.noDirectSubstitutes':
    'Ei suoraan sopivia sijaisia tälle aikavälille ja ehdoille.',
  'substituteModal.bestMatch': 'Paras osuma',
  'substituteModal.keyDetourBadge': 'Avainkaappi +{minutes} min',
  'substituteModal.assignAndNotify': 'Kiinnitä & ilmoita',
  'substituteModal.disqualifiedCount': 'Estyneet / hylätyt ({count})',
  'substituteModal.twoStepSectionTitle':
    '2-vaiheiset ketjuvaihdot ({count})',
  'substituteModal.coversCustomer': '{cleaner} paikkaa kohteen {customer}',
  'substituteModal.executeTwoStepSwap': 'Suorita 2-vaiheinen vaihto',
  'substituteModal.step1Label': 'Vaihe 1:',
  'substituteModal.step2Label': 'Vaihe 2:',
  'substituteModal.moveShiftLabel': 'Siirrä {customer} ({time}, {district})',
  'substituteModal.assignShiftLabel':
    'Kiinnitä {customer} ({time}, {district})',
  'substituteModal.nextWindowSectionTitle': 'Seuraava vapaa aikaikkuna tänään',
  'substituteModal.nextWindowSubtitle':
    'Alkuperäiselle ajalle ei löydy vapaata siivoojaa. Aikaisin sopiva aika tänään:',
  'substituteModal.delayBadge': '+{minutes} min',
  'substituteModal.rescheduleAndAssign': 'Siirrä & kiinnitä',
  'substituteModal.noSameDayWindow':
    'Saman päivän siirtoikkunaa ei ole saatavilla ennen klo 18:00.',

  'autoAssignModal.title': 'Automaattisen paikkauksen vahvistus',
  'autoAssignModal.subtitle':
    'Tarkista ehdotetut kiinnitykset ennen työvuorolistan päivitystä ja SMS-ilmoitusten lähettämistä.',
  'autoAssignModal.directCovers': 'Suorat paikkaukset',
  'autoAssignModal.twoStepSwaps': 'Ketjuvaihdot',
  'autoAssignModal.timeShifts': 'Aikasiirrot',
  'autoAssignModal.keyDetours': 'Avainlisäajat',
  'autoAssignModal.queuedSms': 'Jonossa olevat SMS:t',
  'autoAssignModal.proposedAssignments': 'Ehdotetut kiinnitykset ({count})',
  'autoAssignModal.directBadge': 'Suora',
  'autoAssignModal.twoStepBadge': '2-vaiheinen vaihto',
  'autoAssignModal.timeShiftBadge': 'Aikasiirto',
  'autoAssignModal.leg1Label': 'Osa 1:',
  'autoAssignModal.leg2Label': 'Osa 2:',
  'autoAssignModal.unresolvedTitle': 'Ratkaisemattomat vuorot ({count})',
  'autoAssignModal.smsPreviewTitle': 'Lähtevien SMS-viestien esikatselu ({count})',
  'autoAssignModal.noUncoveredShifts': 'Kaikki vuorot on tällä hetkellä miehitetty.',
  'autoAssignModal.smsFooterNote':
    '{count} lähtevää tekstiviestiä kirjataan vahvistuksen yhteydessä',
  'autoAssignModal.cancel': 'Peruuta',
  'autoAssignModal.confirmApply': 'Vahvista suunnitelma',

  'createShiftModal.title': 'Luo uusi siivousvuoro',
  'createShiftModal.customerName': 'Asiakkaan nimi',
  'createShiftModal.customerPlaceholder': 'esim. Lindqvistin perhe',
  'createShiftModal.address': 'Katuosoite',
  'createShiftModal.addressPlaceholder': 'esim. Vaasankatu 12',
  'createShiftModal.district': 'Alue',
  'createShiftModal.startTime': 'Alkamisaika',
  'createShiftModal.endTime': 'Päättymisaika',
  'createShiftModal.assignCleaner':
    'Valitse siivooja (jätä tyhjäksi avoimeksi)',
  'createShiftModal.unassignedOption': 'Avoin (Vaatii sijaisen)',
  'createShiftModal.keyCustody': 'Avaimen sijainti',
  'createShiftModal.keyInfo': 'Kulku- / avaintiedot',
  'createShiftModal.hasPets': 'Lemmikkejä kohteessa',
  'createShiftModal.requiresCar': 'Vaatii auton',
  'createShiftModal.cancel': 'Peruuta',
  'createShiftModal.submit': 'Luo vuoro',
  'createShiftModal.errRequired': 'Asiakkaan nimi ja katuosoite ovat pakollisia.',
  'createShiftModal.errEndAfterStart':
    'Päättymisajan on oltava alkamisajan jälkeen.',
  'createShiftModal.errCannotAssign': 'Siivoojaa {cleaner} ei voi kiinnittää: {reasons}',

  'reportModal.title': 'Päivän vuorokatsaus',
  'reportModal.subtitle': 'Saman päivän paikkaus- ja avainhallintayhteenveto',
  'reportModal.downloadPdf': 'Lataa PDF',
  'reportModal.orgHeader': 'Kotova Työnjohto • Päivittäinen vuororaportti',
  'reportModal.generatedMeta': 'Päivämäärä: {date} • Luotu klo {time}',
  'reportModal.coveredShifts': 'Miehitetyt vuorot',
  'reportModal.executiveSummary': 'Yhteenveto',
  'reportModal.coverageLog': 'Paikkaukset ja muutokset',
  'reportModal.operationalRisks': 'Riskit ja huomioitavat kohteet',
  'reportModal.recommendations': 'Työnjohdon toimenpidesuositukset',

  'logs.title': 'Automaatio- ja viestiloki',
  'logs.gatewayLabel': 'Simuloitu SMS- / Webhook-yhdyskäytävä',
  'logs.emptyState':
    'Ei vielä tapahtumia. Merkitse siivooja sairaaksi tai kiinnitä sijainen nähdäksesi viestilokin.',
  'logs.toRecipient': 'Vastaanottaja: {recipient}',
  'logs.channel.SMS_CLEANER': 'SMS_SIIVOOJA',
  'logs.channel.SMS_CUSTOMER': 'SMS_ASIAKAS',
  'logs.channel.SYSTEM': 'JÄRJESTELMÄ',

  'sms.cleaner.newShift':
    'Hei {cleaner}, sinulle on varattu uusi vuoro osoitteessa {address} ({district}) klo {timeRange}. Kulku: {keyInfo}.',
  'sms.cleaner.reconfirmed':
    'Hei {cleaner}, vuorosi osoitteessa {address} ({district}) klo {timeRange} on vahvistettu uudelleen työlistallesi. Kulku: {keyInfo}.',
  'sms.cleaner.coverDirect':
    'Hei {cleaner}, sinut on kiinnitetty paikkaamaan henkilön {expectedCleaner} vuoroa osoitteessa {address} ({district}) klo {timeRange}. Kulku: {keyInfo}.',
  'sms.cleaner.coverWithOfficeKeyPickup':
    'Hei {cleaner}, paikkaat henkilön {expectedCleaner} vuoroa osoitteessa {address} ({district}) klo {timeRange}. Nouda avain Pitäjänmäen toimiston avainkaapista (+{keyDetourMinutes} min kiertomatka). Kulku: {keyInfo}.',
  'sms.cleaner.twoStepLeg1':
    'Hei {cleaner}, vuorovaihto: otathan hoitaaksesi henkilön {fromCleaner} vuoron asiakkaalla {customer} osoitteessa {address} ({district}) klo {timeRange}. Kulku: {keyInfo}.',
  'sms.cleaner.twoStepLeg2':
    'Hei {cleaner}, kiitos vuorovaihdosta — sinut on nyt kiinnitetty paikkaamaan henkilön {expectedCleaner} vuoroa asiakkaalla {customer} osoitteessa {address} ({district}) klo {timeRange}. Kulku: {keyInfo}.',
  'sms.cleaner.timeShiftCover':
    'Hei {cleaner}, sinut on kiinnitetty paikkaamaan kohdetta {customer} osoitteessa {address} ({district}) siirretylle ajalle klo {newTimeRange} (+{delayMinutes} min myöhemmin). Kulku: {keyInfo}.',
  'sms.cleaner.timeShiftCoverWithKeyPickup':
    'Hei {cleaner}, sinut on kiinnitetty paikkaamaan kohdetta {customer} osoitteessa {address} ({district}) siirretylle ajalle klo {newTimeRange} (+{delayMinutes} min myöhemmin). Nouda avain Pitäjänmäen toimiston avainkaapista (+{keyDetourMinutes} min kiertomatka). Kulku: {keyInfo}.',
  'sms.customer.newShift':
    'Hei {customer}, siivousvuoronne on vahvistettu. {newCleaner} saapuu sovitusti klo {startTime}.',
  'sms.customer.substitute':
    'Hei {customer}, aikataulupäivitys: {expectedCleaner} on tänään estynyt, joten siivoojamme {newCleaner} saapuu sovitusti klo {startTime}.',
  'sms.customer.twoStepSwapNotice':
    'Hei {customer}, vuorojärjestely: tänään siivouksenne hoitaa {newCleaner} henkilön {expectedCleaner} sijaan. Saapuminen sovitusti klo {startTime}.',
  'sms.customer.timeShiftCover':
    'Hei {customer}, aikataulupäivitys: alun perin klo {originalTime} sovittu siivouksenne on siirretty tänään aikaan klo {newTimeRange} (+{delayMinutes} min), jotta {newCleaner} voi hoitaa käynnin. Ilmoitathan vastaamalla, jos uusi aika ei sovi.',
  'sms.customer.shiftCancelled':
    'Hei {customer}, valitettavasti ajastettu siivouksenne ({timeRange}) on peruttu. Vastaa tähän viestiin sopiaksesi uuden ajan.',
  'sms.system.markedSick':
    '{cleaner} merkitty sairaaksi — {count} vuoro(a) tarvitsee sijaisen.',
  'sms.system.markedAvailable': '{cleaner} merkitty käytettäväksi.',
  'sms.system.twoStepExecuted':
    '2-vaiheinen ketjuvaihto suoritettu: {cleanerA} hoitaa vuoron {shiftSb} ja {cleanerB} vuoron {shiftSa}.',
  'sms.system.recipient': 'Työvuoroautomaatio',
  'sms.system.shiftCreated':
    'Uusi vuoro luotu kohteelle {customer} ({district}) ja merkitty sijaista tarvitsevaksi.',
  'sms.system.shiftUnassigned':
    'Kohteen {customer} ({district}) vuoro vapautettu siivoojalta {cleaner} — tarvitsee nyt sijaisen.',
  'sms.system.shiftDeleted':
    'Kohteen {customer} ({address}, {district}) vuoro peruttiin ja poistettiin listalta.',

  'cleaner.unknown': 'Tuntematon',
  'cleaner.assignedCleanerFallback': 'Nimetty siivooja',
  'createShiftModal.defaultKeyInfo': 'Ovikoodi 1234',
  'createShiftModal.fallbackKeyInfo': 'Asiakas kotona',

  'scoreReason.CONTINUITY_VISITS': 'Siivonnut kohteen {count}x aiemmin',
  'scoreReason.TRAVEL_FROM_PREV': '{minutes} min matka alueelta {district}',
  'scoreReason.FIRST_SHIFT_OF_DAY': 'Päivän ensimmäinen vuoro',
  'scoreReason.TRAVEL_TO_NEXT': '{minutes} min matka alueelle {district}',
  'scoreReason.NO_FOLLOWING_CONFLICT': 'Ei seuraavaa vuororistiriitaa',
  'scoreReason.KEY_DETOUR_REQUIRED': 'Toimiston avainnouto (+{minutes} min)',
  'scoreReason.DIRECT_KEY_ACCESS': 'Suora kulku (0 min lisämatka)',
  'scoreReason.EXCEEDS_DAILY_WORKLOAD': 'Ylittää 7,5 h päivätavoitteen',
  'scoreReason.WORKLOAD_HEADROOM': 'Työaikaa jäljellä ({hours} h / 7,5 h)',

  'report.headlineUncovered':
    'Toimenpiteitä vaaditaan: {count} vuoro(a) odottaa sijaista',
  'report.headlineAllCovered':
    'Kaikki ajastetut vuorot miehitetty — normaali tilanne',
  'report.sickSummaryActive': 'Sairauspoissaolo kirjattu: {cleaners}.',
  'report.sickSummaryNone': 'Ei aktiivisia sairauspoissaoloja.',
  'report.executiveSummary':
    '{covered} / {total} vuoroa ({hours} h) on tällä hetkellä miehitetty {available}/{totalCleaners} käytettävissä olevalla siivoojalla. {sickSummary}',
  'report.noCoverageActions':
    'Kaikki aktiiviset vuorot etenevät alkuperäisen päivälistan mukaisesti.',
  'report.uncoveredRiskItem':
    'Avoin vuoro: {customer}, {district} ({time}) — {origin}.',
  'report.originExpected': 'alkuperäinen siivooja {cleaner}',
  'report.originNewUnassigned': 'uusi avoin vuoro',
  'report.noRisks': 'Ei avoimia vuoroja tai resurssipullonkauloja.',
  'report.recUncovered':
    'Aja sijaislaskenta avoimille vuoroille ja kiinnitä korkeimmat pisteet saanut sopiva siivooja.',
  'report.recAllCovered':
    'Seuraa käynnissä olevia aamuvuoroja ja varmista iltapäivän avainkäytännöt.',
};

export const TRANSLATIONS: Record<Lang, Record<TranslationKey, string>> = {
  en,
  fi,
};

export function t(
  lang: Lang,
  key: TranslationKey,
  params?: TranslationParams,
): string {
  const template = TRANSLATIONS[lang][key];
  if (!params) return template;

  return template.replace(/\{(\w+)\}/g, (_, token: string) => {
    const value = params[token];
    return value !== undefined ? String(value) : `{${token}}`;
  });
}

export function translateKeyLocation(
  lang: Lang,
  keyLocation: KeyLocation,
): string {
  switch (keyLocation) {
    case 'CUSTOMER_HOME':
      return t(lang, 'keyLocation.CUSTOMER_HOME');
    case 'OFFICE':
      return t(lang, 'keyLocation.OFFICE');
    case 'CLEANER':
      return t(lang, 'keyLocation.CLEANER');
  }
}

export function translateKeyLocationBadge(
  lang: Lang,
  keyLocation: KeyLocation,
): string {
  switch (keyLocation) {
    case 'CUSTOMER_HOME':
      return t(lang, 'keyLocation.badge.CUSTOMER_HOME');
    case 'OFFICE':
      return t(lang, 'keyLocation.badge.OFFICE');
    case 'CLEANER':
      return t(lang, 'keyLocation.badge.CLEANER');
  }
}

export function translateStrategyPreset(
  lang: Lang,
  preset: DispatchStrategyPreset,
): string {
  switch (preset) {
    case 'BALANCED':
      return t(lang, 'strategy.BALANCED');
    case 'FASTEST_ARRIVAL':
      return t(lang, 'strategy.FASTEST_ARRIVAL');
    case 'CUSTOMER_CONTINUITY':
      return t(lang, 'strategy.CUSTOMER_CONTINUITY');
  }
}

export function translateBlockCode(
  lang: Lang,
  code: DisqualificationReasonCode,
): string {
  switch (code) {
    case 'CLEANER_UNAVAILABLE':
      return t(lang, 'blockCode.CLEANER_UNAVAILABLE');
    case 'PET_ALLERGY':
      return t(lang, 'blockCode.PET_ALLERGY');
    case 'CAR_REQUIRED':
      return t(lang, 'blockCode.CAR_REQUIRED');
    case 'SHIFT_OVERLAP':
      return t(lang, 'blockCode.SHIFT_OVERLAP');
    case 'TRAVEL_CONFLICT_PREV':
      return t(lang, 'blockCode.TRAVEL_CONFLICT_PREV');
    case 'TRAVEL_CONFLICT_NEXT':
      return t(lang, 'blockCode.TRAVEL_CONFLICT_NEXT');
    case 'KEY_DETOUR_TRAVEL_CONFLICT':
      return t(lang, 'blockCode.KEY_DETOUR_TRAVEL_CONFLICT');
  }
}

export function formatDisqualificationBlock(
  lang: Lang,
  block: DisqualificationBlock,
): string {
  switch (block.code) {
    case 'CLEANER_UNAVAILABLE':
      return t(lang, 'blockCode.CLEANER_UNAVAILABLE');
    case 'PET_ALLERGY':
      return t(lang, 'blockCode.PET_ALLERGY');
    case 'CAR_REQUIRED':
      return t(lang, 'blockCode.CAR_REQUIRED');
    case 'SHIFT_OVERLAP':
      return t(lang, 'blockDetail.SHIFT_OVERLAP', {
        start: formatMinutes(block.overlapStartMinutes),
        end: formatMinutes(block.overlapEndMinutes),
      });
    case 'TRAVEL_CONFLICT_PREV':
      return t(lang, 'blockDetail.TRAVEL_CONFLICT_PREV', {
        district: block.fromDistrict,
        required: block.requiredMinutes,
        gap: block.availableGapMinutes,
      });
    case 'TRAVEL_CONFLICT_NEXT':
      return t(lang, 'blockDetail.TRAVEL_CONFLICT_NEXT', {
        district: block.toDistrict,
        required: block.requiredMinutes,
        gap: block.availableGapMinutes,
      });
    case 'KEY_DETOUR_TRAVEL_CONFLICT':
      return t(lang, 'blockDetail.KEY_DETOUR_TRAVEL_CONFLICT', {
        district: block.fromDistrict,
        travel: block.travelMinutes,
        detour: block.keyDetourMinutes,
        required: block.requiredMinutes,
        gap: block.availableGapMinutes,
      });
  }
}

export function formatScoreReason(lang: Lang, reason: ScoreReason): string {
  if (!reason.code) return reason.label;

  switch (reason.code) {
    case 'CONTINUITY_VISITS':
      return t(lang, 'scoreReason.CONTINUITY_VISITS', reason.params);
    case 'TRAVEL_FROM_PREV':
      return t(lang, 'scoreReason.TRAVEL_FROM_PREV', reason.params);
    case 'FIRST_SHIFT_OF_DAY':
      return t(lang, 'scoreReason.FIRST_SHIFT_OF_DAY');
    case 'TRAVEL_TO_NEXT':
      return t(lang, 'scoreReason.TRAVEL_TO_NEXT', reason.params);
    case 'NO_FOLLOWING_CONFLICT':
      return t(lang, 'scoreReason.NO_FOLLOWING_CONFLICT');
    case 'KEY_DETOUR_REQUIRED':
      return t(lang, 'scoreReason.KEY_DETOUR_REQUIRED', reason.params);
    case 'DIRECT_KEY_ACCESS':
      return t(lang, 'scoreReason.DIRECT_KEY_ACCESS');
    case 'EXCEEDS_DAILY_WORKLOAD':
      return t(lang, 'scoreReason.EXCEEDS_DAILY_WORKLOAD');
    case 'WORKLOAD_HEADROOM':
      return t(lang, 'scoreReason.WORKLOAD_HEADROOM', reason.params);
  }
}
