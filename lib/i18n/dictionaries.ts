import type { SupportedLocale } from '../currency';
import type { ModuleKey, NavGroupId } from '../navigation';
import type { ValidationErrorCode } from '../settings-validation';

export interface ModuleCopy {
  navLabel: string;
  title: string;
  description: string;
  emptyTitle: string;
  emptyDescription: string;
  plannedFeatureSummary: string;
}

export interface Dictionary {
  dir: 'ltr' | 'rtl';
  localeLabel: string;
  brandSubtitle: string;
  navGroups: Record<NavGroupId, string>;
  modules: Record<ModuleKey, ModuleCopy>;
  common: {
    phase1Label: string;
    phase1NoticeTitle: string;
    phase1NoticeBody: string;
    moduleNotImplemented: string;
    plannedFor: string;
    noDatabaseConnected: string;
    zeroRecords: string;
    searchPlaceholder: string;
    resetFilters: string;
    allFilter: string;
    toggleThemeLight: string;
    toggleThemeDark: string;
    openNavigation: string;
    closeNavigation: string;
    collapseSidebar: string;
    expandSidebar: string;
    languageSelectorLabel: string;
    currencyLabel: string;
    timezoneLabel: string;
    marketLabel: string;
    tunisia: string;
    workspace: string;
    noFilterMatch: string;
    upcomingActionNote: string;
  };
  dashboard: {
    metricsHeading: string;
    metricsFootnote: string;
    kpiFleet: string;
    kpiActiveRentals: string;
    kpiPendingReturns: string;
    kpiMonthlyRevenue: string;
    kpiSubZero: string;
    kpiSubNoDb: string;
    modulesHeading: string;
    modulesSubheading: string;
    openModule: string;
    statusFoundation: string;
    quickReadinessHeading: string;
    readinessItems: readonly {
      title: string;
      detail: string;
      status: string;
    }[];
  };
  tables: {
    vehicles: {
      filters: { all: string; available: string; rented: string; maintenance: string };
      columns: readonly string[];
      actionLabel: string;
    };
    customers: {
      filters: { all: string; individual: string; corporate: string };
      columns: readonly string[];
      actionLabel: string;
    };
    reservations: {
      filters: { all: string; pending: string; confirmed: string; active: string; completed: string };
      columns: readonly string[];
      actionLabel: string;
    };
    contracts: {
      filters: { all: string; draft: string; signed: string; closed: string };
      columns: readonly string[];
      actionLabel: string;
    };
    payments: {
      filters: { all: string; paid: string; partial: string; deposit: string; unpaid: string };
      columns: readonly string[];
      actionLabel: string;
      summaryReceived: string;
      summaryDeposits: string;
      summaryOutstanding: string;
    };
    maintenance: {
      filters: { all: string; scheduled: string; inProgress: string; completed: string };
      columns: readonly string[];
      actionLabel: string;
    };
    reports: {
      periods: { month: string; quarter: string; year: string };
      kpiUtilization: string;
      kpiRevenue: string;
      kpiAvgDuration: string;
      kpiMaintenanceCost: string;
      columns: readonly string[];
      exportLabel: string;
    };
  };
  calendar: {
    weekdays: readonly string[];
    previousMonth: string;
    nextMonth: string;
    today: string;
    viewMonth: string;
    viewList: string;
    selectedDateLabel: string;
    noScheduledEvents: string;
    legendHint: string;
  };
  assistant: {
    noticeTitle: string;
    noticeBody: string;
    promptPlaceholder: string;
    sendButton: string;
    plannedCapabilitiesTitle: string;
    plannedCapabilities: readonly {
      title: string;
      description: string;
    }[];
    disabledFeedback: string;
  };
  settings: {
    identitySectionTitle: string;
    identitySectionDesc: string;
    regionalSectionTitle: string;
    regionalSectionDesc: string;
    fields: {
      agencyName: string;
      agencyNamePlaceholder: string;
      legalName: string;
      legalNamePlaceholder: string;
      taxId: string;
      taxIdPlaceholder: string;
      taxIdHelp: string;
      email: string;
      emailPlaceholder: string;
      phone: string;
      phonePlaceholder: string;
      city: string;
      cityPlaceholder: string;
      address: string;
      addressPlaceholder: string;
      currency: string;
      timezone: string;
      defaultLanguage: string;
      vatRatePercent: string;
      vatHelp: string;
    };
    validateButton: string;
    resetButton: string;
    validationSuccessTitle: string;
    validationSuccessBody: string;
    validationErrorSummary: string;
    errors: Record<ValidationErrorCode, string>;
  };
  customersDirectory: {
    title: string;
    description: string;
    refreshLabel: string;
    refreshAriaLabel: string;
    refreshingLabel: string;
    retryLabel: string;
    loadErrorFallback: string;
    networkError: string;
    roles: Record<'owner' | 'manager' | 'agent', string>;
    stats: {
      totalLabel: string;
      totalNote: string;
      individualLabel: string;
      individualNote: string;
      corporateLabel: string;
      corporateNote: string;
      withEmailLabel: string;
      withEmailNote: string;
    };
    searchPlaceholder: string;
    searchAriaLabel: string;
    typeFilterAriaLabel: string;
    typeFilters: {
      all: string;
      individual: string;
      corporate: string;
    };
    typeBadges: {
      individual: string;
      corporate: string;
    };
    sortAriaLabel: string;
    sortPrefix: string;
    sortOptions: {
      newest: string;
      oldest: string;
      name_asc: string;
      name_desc: string;
    };
    resetFiltersLabel: string;
    tableAriaLabel: string;
    columns: {
      customer: string;
      type: string;
      phone: string;
      email: string;
      city: string;
      createdAt: string;
    };
    emptyAgencyTitle: string;
    emptyAgencyDescription: string;
    emptyFilterTitle: string;
    emptyFilterDescription: string;
    notProvided: string;
    loadingLabel: string;
    addButtonLabel: string;
    addFirstButtonLabel: string;
    createSuccessBanner: string;
    dismissBannerLabel: string;
    addModal: {
      title: string;
      subtitle: string;
      closeAriaLabel: string;
      sectionIdentity: string;
      sectionContact: string;
      sectionAddress: string;
      sectionNotes: string;
      customerTypeLabel: string;
      fullNameLabel: string;
      fullNamePlaceholder: string;
      companyNameLabel: string;
      companyNamePlaceholder: string;
      phoneLabel: string;
      phonePlaceholder: string;
      phoneHelper: string;
      emailLabel: string;
      emailPlaceholder: string;
      addressLabel: string;
      addressPlaceholder: string;
      cityLabel: string;
      cityPlaceholder: string;
      countryLabel: string;
      notesLabel: string;
      notesPlaceholder: string;
      cancelLabel: string;
      submitLabel: string;
      submittingLabel: string;
      validationSummaryError: string;
    };
    detailDrawer: {
      kicker: string;
      loadingTitle: string;
      loadingAriaLabel: string;
      errorTitle: string;
      closeAriaLabel: string;
      closeLabel: string;
      retryLabel: string;
      openDetailAriaPrefix: string;
      sectionIdentity: string;
      sectionContact: string;
      sectionAddress: string;
      sectionNotes: string;
      sectionTimestamps: string;
      customerTypeLabel: string;
      fullNameLabel: string;
      companyNameLabel: string;
      phoneLabel: string;
      emailLabel: string;
      addressLabel: string;
      cityLabel: string;
      countryLabel: string;
      notesLabel: string;
      noNotesLabel: string;
      createdAtLabel: string;
      updatedAtLabel: string;
      editButtonLabel: string;
      editTitle: string;
      editSubtitle: string;
      saveLabel: string;
      savingLabel: string;
      cancelLabel: string;
      noChangesMessage: string;
      updateSuccessBanner: string;
      drivers: {
        sectionTitle: string;
        refreshLabel: string;
        refreshAriaLabel: string;
        loadingLabel: string;
        loadingAriaLabel: string;
        errorTitle: string;
        retryLabel: string;
        emptyTitle: string;
        emptyDescription: string;
        driverCountSingular: string;
        driverCountPlural: string;
        statusActive: string;
        statusInactive: string;
        issuingCountryLabel: string;
        licenceCategoryLabel: string;
        licenceExpiresOnLabel: string;
        verificationStatusLabel: string;
        eligibilityLabel: string;
        warningsLabel: string;
        verificationNotesLabel: string;
        legalNotice: string;
        verificationStatuses: {
          unverified: string;
          pending: string;
          verified: string;
          rejected: string;
        };
        eligibilityStatuses: {
          blocked: string;
          attention_required: string;
          checks_passed_manual_review_required: string;
        };
        flagMessages: {
          driver_inactive: string;
          licence_expiry_missing: string;
          licence_expired: string;
          licence_expires_during_rental: string;
          licence_expiring_soon: string;
          verification_unverified: string;
          verification_pending: string;
          verification_rejected: string;
          licence_category_missing: string;
          licence_category_mismatch: string;
          issuing_country_missing: string;
          foreign_licence_manual_check: string;
        };
        addForm: {
          addButtonLabel: string;
          title: string;
          subtitle: string;
          fullNameLabel: string;
          fullNamePlaceholder: string;
          issuingCountryLabel: string;
          issuingCountryEmptyOption: string;
          licenceCategoryLabel: string;
          licenceCategoryEmptyOption: string;
          licenceExpiresOnLabel: string;
          licenceExpiresOnHelper: string;
          cancelLabel: string;
          submitLabel: string;
          submittingLabel: string;
          createSuccessBanner: string;
          dismissBannerLabel: string;
        };
        editForm: {
          editButtonLabel: string;
          editButtonAriaPrefix: string;
          title: string;
          subtitle: string;
          cancelLabel: string;
          saveLabel: string;
          savingLabel: string;
          noChangesMessage: string;
          verifiedLicenceChangeWarning: string;
          updateSuccessBanner: string;
          updateSuccessVerifiedReviewBanner: string;
        };
        verificationForm: {
          buttonLabel: string;
          buttonAriaPrefix: string;
          title: string;
          manualReviewNotice: string;
          statusLabel: string;
          notesLabel: string;
          notesPlaceholder: string;
          notesHelper: string;
          clearNotesLabel: string;
          cancelLabel: string;
          saveLabel: string;
          savingLabel: string;
          noChangesMessage: string;
          updateSuccessBanner: string;
        };
        activation: {
          deactivateButtonLabel: string;
          reactivateButtonLabel: string;
          deactivateAriaPrefix: string;
          reactivateAriaPrefix: string;
          confirmDeactivateTitle: string;
          confirmDeactivateBody: string;
          confirmDeactivateButton: string;
          cancelLabel: string;
          updatingLabel: string;
          deactivatedSuccessBanner: string;
          reactivatedSuccessBanner: string;
        };
      };
    };
  };
}

const EN_DICTIONARY: Dictionary = {
  dir: 'ltr',
  localeLabel: 'EN',
  brandSubtitle: 'Car rental operations',
  navGroups: {
    overview: 'Overview',
    operations: 'Operations',
    finance: 'Finance & Fleet',
    platform: 'Intelligence & Agency',
  },
  modules: {
    dashboard: {
      navLabel: 'Dashboard',
      title: 'Dashboard',
      description:
        'Operational overview of your rental agency connected to Supabase PostgreSQL.',
      emptyTitle: 'No operational records yet',
      emptyDescription:
        'Your agency vehicles, customers, and reservations will appear here as soon as they are created.',
      plannedFeatureSummary: 'Fleet summary, daily bookings, and real-time TND indicators.',
    },
    vehicles: {
      navLabel: 'Vehicles',
      title: 'Vehicles',
      description:
        'Fleet registry, registration plates, vehicle categories, daily rates in TND, and live availability.',
      emptyTitle: 'No vehicles recorded',
      emptyDescription:
        'Your fleet records will appear here once the vehicle management module is enabled in Phase 5.',
      plannedFeatureSummary: 'Vehicle profiles, TND pricing, odometer logs, insurance, and documents.',
    },
    customers: {
      navLabel: 'Customers',
      title: 'Customers',
      description:
        'Individual and corporate customer directory for your agency, connected to Supabase PostgreSQL.',
      emptyTitle: 'No customers recorded',
      emptyDescription:
        'No customers have been recorded for this agency in Supabase yet.',
      plannedFeatureSummary: 'Customer directory, multi-field search, and type filtering.',
    },
    reservations: {
      navLabel: 'Reservations',
      title: 'Reservations',
      description:
        'Booking requests, confirmations, pickups, and returns with automatic date conflict checks.',
      emptyTitle: 'No reservations recorded',
      emptyDescription:
        'Bookings created by your staff will appear here with exact 3-decimal TND pricing.',
      plannedFeatureSummary: 'Booking workflow, conflict prevention, pricing rules, and status tracking.',
    },
    calendar: {
      navLabel: 'Calendar',
      title: 'Calendar',
      description:
        'Live schedule of vehicle pickups, returns and ongoing rentals in your agency timezone.',
      emptyTitle: 'No scheduled movements',
      emptyDescription:
        'Select a date to see your agency reservations and handover activities.',
      plannedFeatureSummary: 'Multi-vehicle visual schedule, handovers, and service windows.',
    },
    contracts: {
      navLabel: 'Contracts',
      title: 'Contracts',
      description:
        'Rental agreements, pickup/return inspection checklists, deductibles, and security deposits.',
      emptyTitle: 'No contracts issued',
      emptyDescription:
        'Contracts linked to confirmed bookings with sequential agency numbering will be available in Phase 4.',
      plannedFeatureSummary: 'PDF contract generation, vehicle check-in/out, mileage, and deposits.',
    },
    payments: {
      navLabel: 'Payments',
      title: 'Payments',
      description:
        'Ledger of payments, advances, security deposits, and customer balances in Tunisian Dinars (TND).',
      emptyTitle: 'No payments recorded',
      emptyDescription:
        'No transactions are present yet. Cash, card, check, and bank transfer entries will be tracked to the exact millime.',
      plannedFeatureSummary: 'Receipts, deposit refunds, payment methods, and overdue balance tracking.',
    },
    maintenance: {
      navLabel: 'Maintenance',
      title: 'Maintenance',
      description:
        'Scheduled oil changes, technical inspections, insurance renewals, road tax, and workshop repairs.',
      emptyTitle: 'No maintenance tasks',
      emptyDescription:
        'Regulatory deadlines (technical inspection, insurance, vignette) and workshop jobs will be tracked here.',
      plannedFeatureSummary: 'Mileage intervals, legal expirations, workshop expenses, and reminders.',
    },
    reports: {
      navLabel: 'Reports',
      title: 'Reports',
      description:
        'Real booking counts, committed values, and rental days drawn from your agency records.',
      emptyTitle: 'No analytics available',
      emptyDescription:
        'Reports do not display fabricated metrics. Calculations will run strictly on verified agency records.',
      plannedFeatureSummary: 'Vehicle profitability, monthly utilization, and accounting exports.',
    },
    assistant: {
      navLabel: 'AI Assistant',
      title: 'AI Assistant',
      description:
        'Upcoming operational copilot for fleet analysis, pricing guidance, and agency summaries.',
      emptyTitle: 'Gemini integration planned for a later phase',
      emptyDescription:
        'As planned, no Gemini API integration or AI calls are active yet.',
      plannedFeatureSummary: 'Natural-language queries on fleet availability, alerts, and summaries.',
    },
    settings: {
      navLabel: 'Settings',
      title: 'Agency Settings',
      description:
        'Configure your agency legal identity, contact details, and Tunisia regional defaults.',
      emptyTitle: 'Agency settings loaded',
      emptyDescription:
        'The details shown below are loaded directly from your persisted agency record in Supabase PostgreSQL.',
      plannedFeatureSummary: 'Agency profile, TND currency, Africa/Tunis timezone, VAT, and team.',
    },
  },
  common: {
    phase1Label: 'KIRALIS · Agency workspace',
    phase1NoticeTitle: 'Operational module in preparation',
    phase1NoticeBody:
      'Your Supabase account and agency are connected. This operational module will be enabled in an upcoming phase; zero fabricated data is displayed.',
    moduleNotImplemented: 'Upcoming module',
    plannedFor: 'Scheduled for',
    noDatabaseConnected: '0 records',
    zeroRecords: '0 records',
    searchPlaceholder: 'Search…',
    resetFilters: 'Reset',
    allFilter: 'All',
    toggleThemeLight: 'Switch to light theme',
    toggleThemeDark: 'Switch to dark theme',
    openNavigation: 'Open navigation menu',
    closeNavigation: 'Close navigation menu',
    collapseSidebar: 'Collapse sidebar',
    expandSidebar: 'Expand sidebar',
    languageSelectorLabel: 'Select interface language',
    currencyLabel: 'Currency',
    timezoneLabel: 'Timezone',
    marketLabel: 'Market',
    tunisia: 'Tunisia',
    workspace: 'Agency workspace',
    noFilterMatch: 'No matching results — no records are stored in the database yet.',
    upcomingActionNote: 'Available when this module is enabled',
  },
  dashboard: {
    metricsHeading: 'Agency indicators',
    metricsFootnote:
      'Real counts from Supabase: 0 displayed whenever your agency has no records yet.',
    kpiFleet: 'Fleet vehicles',
    kpiActiveRentals: 'Active rentals',
    kpiPendingReturns: 'Returns due today',
    kpiMonthlyRevenue: 'Monthly revenue',
    kpiSubZero: '0 recorded',
    kpiSubNoDb: '0 recorded',
    modulesHeading: 'KIRALIS module architecture',
    modulesSubheading:
      'Navigate to any module to inspect screen layouts, tables, empty states, and planned scope.',
    openModule: 'Open',
    statusFoundation: 'Foundation ready',
    quickReadinessHeading: 'Active foundation defaults',
    readinessItems: [
      {
        title: 'Currency & monetary precision',
        detail: 'Tunisian Dinar (TND) formatted to 3 decimal places using integer millime math.',
        status: 'Active',
      },
      {
        title: 'Localization & timezone',
        detail: 'French default with English and Arabic translations prepared, Africa/Tunis timezone.',
        status: 'Active',
      },
      {
        title: 'Supabase persistence & RLS',
        detail: 'Per-agency tenant isolation, Supabase Auth, and PostgreSQL schemas.',
        status: 'Active',
      },
      {
        title: 'Gemini AI Assistant',
        detail: 'Server-side operational assistant connected after real agency data is live.',
        status: 'Phase 6',
      },
    ],
  },
  tables: {
    vehicles: {
      filters: { all: 'All', available: 'Available', rented: 'Rented', maintenance: 'Maintenance' },
      columns: ['Plate', 'Vehicle', 'Category', 'Odometer', 'Daily rate', 'Status'],
      actionLabel: 'Add vehicle',
    },
    customers: {
      filters: { all: 'All', individual: 'Individuals', corporate: 'Corporate' },
      columns: ['Customer', 'Type', 'ID / Passport', 'Phone', 'Rentals', 'Status'],
      actionLabel: 'Add customer',
    },
    reservations: {
      filters: { all: 'All', pending: 'Pending', confirmed: 'Confirmed', active: 'Active', completed: 'Completed' },
      columns: ['Reference', 'Customer', 'Vehicle', 'Dates', 'Estimated total', 'Status'],
      actionLabel: 'New reservation',
    },
    contracts: {
      filters: { all: 'All', draft: 'Drafts', signed: 'Signed', closed: 'Closed' },
      columns: ['Contract #', 'Reservation', 'Customer', 'Deposit', 'Total incl. VAT', 'Status'],
      actionLabel: 'New contract',
    },
    payments: {
      filters: { all: 'All', paid: 'Paid', partial: 'Partial', deposit: 'Deposits', unpaid: 'Unpaid' },
      columns: ['Date', 'Reference', 'Customer', 'Method', 'Amount (TND)', 'Status'],
      actionLabel: 'Record payment',
      summaryReceived: 'Collected in period',
      summaryDeposits: 'Deposits held',
      summaryOutstanding: 'Outstanding balance',
    },
    maintenance: {
      filters: { all: 'All', scheduled: 'Scheduled', inProgress: 'In progress', completed: 'Completed' },
      columns: ['Vehicle', 'Service', 'Due date', 'Provider', 'Cost (TND)', 'Status'],
      actionLabel: 'Schedule service',
    },
    reports: {
      periods: { month: 'Current month', quarter: 'Quarter', year: 'Year' },
      kpiUtilization: 'Utilization rate',
      kpiRevenue: 'Collected revenue',
      kpiAvgDuration: 'Average duration',
      kpiMaintenanceCost: 'Maintenance cost',
      columns: ['Vehicle', 'Days rented', 'Utilization', 'Revenue (TND)', 'Maintenance (TND)', 'Net margin'],
      exportLabel: 'Export CSV',
    },
  },
  calendar: {
    weekdays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    previousMonth: 'Previous month',
    nextMonth: 'Next month',
    today: 'Today',
    viewMonth: 'Month grid',
    viewList: 'Month list',
    selectedDateLabel: 'Selected date',
    noScheduledEvents:
      'No reservation activity is scheduled for this date.',
    legendHint: 'Dates use the timezone configured for your agency.',
  },
  assistant: {
    noticeTitle: 'AI Assistant in preparation',
    noticeBody:
      'No Gemini API key or AI calls are active yet. This screen prepares the conversational workspace for a future phase.',
    promptPlaceholder: 'Ask a question about your fleet or reservations (available in Phase 6)…',
    sendButton: 'Unavailable',
    plannedCapabilitiesTitle: 'Planned capabilities upon Gemini activation',
    plannedCapabilities: [
      {
        title: 'Fleet availability & conflict checks',
        description: 'Identify available vehicles for a date window and spot tight turnarounds.',
      },
      {
        title: 'Compliance deadline summary',
        description: 'List upcoming technical inspections, insurance renewals, and service intervals.',
      },
      {
        title: 'TND cashflow overview',
        description: 'Summarize open balances, held deposits, and monthly category performance.',
      },
    ],
    disabledFeedback: 'AI prompts will be enabled once server-side Gemini integration is added.',
  },
  settings: {
    identitySectionTitle: 'Agency identity',
    identitySectionDesc:
      'Legal and contact details that will appear on future rental contracts and payment receipts.',
    regionalSectionTitle: 'Regional & tax defaults',
    regionalSectionDesc:
      'Defaults preconfigured for Tunisia (3-decimal TND currency, Africa/Tunis timezone).',
    fields: {
      agencyName: 'Agency trading name',
      agencyNamePlaceholder: 'e.g. Atlas Mobility Tunis',
      legalName: 'Legal entity name',
      legalNamePlaceholder: 'e.g. Atlas Mobility SARL',
      taxId: 'Tax registration ID',
      taxIdPlaceholder: 'e.g. 1234567/A/M/000',
      taxIdHelp: 'Tunisian Matricule Fiscal shown on invoices and contracts.',
      email: 'Business email',
      emailPlaceholder: 'contact@agency.tn',
      phone: 'Primary phone',
      phonePlaceholder: '+216 71 000 000',
      city: 'City / Governorate',
      cityPlaceholder: 'Tunis',
      address: 'Street address',
      addressPlaceholder: 'Avenue Habib Bourguiba, Tunis',
      currency: 'Default currency',
      timezone: 'Timezone',
      defaultLanguage: 'Default document language',
      vatRatePercent: 'VAT rate (%)',
      vatHelp: 'Standard Tunisian VAT rate: 19%.',
    },
    validateButton: 'Validate form',
    resetButton: 'Clear',
    validationSuccessTitle: 'Form validated',
    validationSuccessBody:
      'All entered fields match the expected agency profile format.',
    validationErrorSummary: 'Please fix the highlighted fields before continuing.',
    errors: {
      required: 'This field is required.',
      invalid_email: 'Please enter a valid email address.',
      invalid_phone: 'Please enter a valid phone number (8 to 20 characters).',
      invalid_vat: 'VAT rate must be between 0 and 100.',
    },
  },
  customersDirectory: {
    title: 'Customers',
    description:
      'Browse and filter individual and corporate customers registered in your agency.',
    refreshLabel: 'Refresh',
    refreshAriaLabel: 'Refresh customer directory',
    refreshingLabel: 'Refreshing…',
    retryLabel: 'Retry',
    loadErrorFallback:
      'Unable to refresh the customer directory from Supabase.',
    networkError: 'Network error while loading customers.',
    roles: {
      owner: 'Owner',
      manager: 'Manager',
      agent: 'Agent',
    },
    stats: {
      totalLabel: 'Total customers',
      totalNote: 'Registered in your agency',
      individualLabel: 'Individuals',
      individualNote: 'Personal accounts',
      corporateLabel: 'Companies',
      corporateNote: 'Corporate accounts',
      withEmailLabel: 'With email',
      withEmailNote: 'Email address on file',
    },
    searchPlaceholder: 'Search by name, company, email, or phone…',
    searchAriaLabel: 'Search customer directory',
    typeFilterAriaLabel: 'Filter by customer type',
    typeFilters: {
      all: 'All',
      individual: 'Individuals',
      corporate: 'Companies',
    },
    typeBadges: {
      individual: 'Individual',
      corporate: 'Company',
    },
    sortAriaLabel: 'Sort customers',
    sortPrefix: 'Sort',
    sortOptions: {
      newest: 'Newest first',
      oldest: 'Oldest first',
      name_asc: 'Name (A → Z)',
      name_desc: 'Name (Z → A)',
    },
    resetFiltersLabel: 'Reset',
    tableAriaLabel: 'Agency customer directory',
    columns: {
      customer: 'Customer',
      type: 'Type',
      phone: 'Phone',
      email: 'Email',
      city: 'City',
      createdAt: 'Created',
    },
    emptyAgencyTitle: 'No customers registered in your agency',
    emptyAgencyDescription:
      'Your agency does not have any customer records in Supabase yet. Registered customers will appear here automatically.',
    emptyFilterTitle: 'No customers match your filters',
    emptyFilterDescription:
      'Adjust your search query or reset active filters to view the full customer directory.',
    notProvided: 'Not provided',
    loadingLabel: 'Loading customer directory…',
    addButtonLabel: 'Add customer',
    addFirstButtonLabel: 'Add first customer',
    createSuccessBanner: 'Customer saved successfully to the directory.',
    dismissBannerLabel: 'Dismiss',
    addModal: {
      title: 'Add customer',
      subtitle: 'Create an individual or company customer record for your agency.',
      closeAriaLabel: 'Close modal',
      sectionIdentity: 'Identity',
      sectionContact: 'Contact details',
      sectionAddress: 'Address',
      sectionNotes: 'Internal notes',
      customerTypeLabel: 'Customer type',
      fullNameLabel: 'Full name',
      fullNamePlaceholder: 'e.g. Sami Ben Ali',
      companyNameLabel: 'Company name',
      companyNamePlaceholder: 'e.g. Atlas Mobility SARL',
      phoneLabel: 'Phone',
      phonePlaceholder: '+216 22 123 456',
      phoneHelper: 'International format recommended (e.g. +216 22 123 456).',
      emailLabel: 'Email',
      emailPlaceholder: 'customer@example.tn',
      addressLabel: 'Address',
      addressPlaceholder: 'e.g. 12 Avenue Habib Bourguiba',
      cityLabel: 'City',
      cityPlaceholder: 'e.g. Tunis',
      countryLabel: 'Country',
      notesLabel: 'Internal notes',
      notesPlaceholder: 'Helpful notes for your team (optional)…',
      cancelLabel: 'Cancel',
      submitLabel: 'Save customer',
      submittingLabel: 'Saving…',
      validationSummaryError: 'Please fix the highlighted fields below.',
    },
    detailDrawer: {
      kicker: 'Customer profile',
      loadingTitle: 'Loading customer profile…',
      loadingAriaLabel: 'Loading customer details',
      errorTitle: 'Unable to load this customer profile',
      closeAriaLabel: 'Close customer profile',
      closeLabel: 'Close',
      retryLabel: 'Retry',
      openDetailAriaPrefix: 'View customer profile for',
      sectionIdentity: 'Identity',
      sectionContact: 'Contact details',
      sectionAddress: 'Address & country',
      sectionNotes: 'Internal notes',
      sectionTimestamps: 'Record timestamps',
      customerTypeLabel: 'Customer type',
      fullNameLabel: 'Full name',
      companyNameLabel: 'Company name',
      phoneLabel: 'Phone',
      emailLabel: 'Email',
      addressLabel: 'Address',
      cityLabel: 'City',
      countryLabel: 'Country',
      notesLabel: 'Internal notes',
      noNotesLabel: 'No internal notes recorded.',
      createdAtLabel: 'Created on',
      updatedAtLabel: 'Last updated',
      editButtonLabel: 'Edit',
      editTitle: 'Edit customer',
      editSubtitle: 'Update the editable details for this customer profile.',
      saveLabel: 'Save changes',
      savingLabel: 'Saving…',
      cancelLabel: 'Cancel',
      noChangesMessage: 'No changes to save.',
      updateSuccessBanner: 'Customer profile updated successfully.',
      drivers: {
        sectionTitle: 'Authorized drivers',
        refreshLabel: 'Refresh',
        refreshAriaLabel: 'Refresh authorized drivers',
        loadingLabel: 'Loading authorized drivers…',
        loadingAriaLabel: 'Loading authorized drivers',
        errorTitle: 'Unable to load authorized drivers',
        retryLabel: 'Retry',
        emptyTitle: 'No authorized drivers registered',
        emptyDescription:
          'No authorized drivers are linked to this customer in Supabase yet.',
        driverCountSingular: 'driver',
        driverCountPlural: 'drivers',
        statusActive: 'Active',
        statusInactive: 'Inactive',
        issuingCountryLabel: 'Issuing country',
        licenceCategoryLabel: 'Licence category',
        licenceExpiresOnLabel: 'Licence expiry',
        verificationStatusLabel: 'Verification status',
        eligibilityLabel: 'Operational pre-check',
        warningsLabel: 'Checks & warnings',
        verificationNotesLabel: 'Internal verification notes',
        legalNotice:
          'Operational pre-check only: this never proves legal driving eligibility. Inspect the physical driving licence and apply local jurisdiction rules before vehicle handover.',
        verificationStatuses: {
          unverified: 'Unverified',
          pending: 'Pending',
          verified: 'Verified',
          rejected: 'Rejected',
        },
        eligibilityStatuses: {
          blocked: 'Blocked',
          attention_required: 'Attention required',
          checks_passed_manual_review_required: 'Checks passed · Manual review',
        },
        flagMessages: {
          driver_inactive: 'This driver is marked inactive for this customer.',
          licence_expiry_missing:
            'Driving licence expiration date is missing.',
          licence_expired:
            'Driving licence has expired.',
          licence_expires_during_rental:
            'Driving licence expires before the rental period ends.',
          licence_expiring_soon:
            'Driving licence is approaching expiration.',
          verification_unverified:
            'Driving licence has not been manually verified yet.',
          verification_pending:
            'Driving licence verification is pending.',
          verification_rejected:
            'Driver verification has been rejected.',
          licence_category_missing:
            'Driving licence category is missing.',
          licence_category_mismatch:
            'Driving licence category may not cover the target vehicle.',
          issuing_country_missing:
            'Driving licence issuing country is missing.',
          foreign_licence_manual_check:
            'Foreign licence: verify local acceptance rules and international permit requirements.',
        },
        addForm: {
          addButtonLabel: 'Add driver',
          title: 'Add authorized driver',
          subtitle:
            'New drivers are saved as Unverified until manually reviewed by your agency.',
          fullNameLabel: 'Driver full name',
          fullNamePlaceholder: 'e.g. Youssef Trabelsi',
          issuingCountryLabel: 'Licence issuing country',
          issuingCountryEmptyOption: 'Not specified (optional)',
          licenceCategoryLabel: 'Licence category',
          licenceCategoryEmptyOption: 'Not specified (optional)',
          licenceExpiresOnLabel: 'Licence expiration date',
          licenceExpiresOnHelper:
            'Optional. No licence numbers or document scans are collected here.',
          cancelLabel: 'Cancel',
          submitLabel: 'Save driver',
          submittingLabel: 'Saving…',
          createSuccessBanner:
            'Authorized driver added with Unverified status.',
          dismissBannerLabel: 'Dismiss',
        },
        editForm: {
          editButtonLabel: 'Edit',
          editButtonAriaPrefix: 'Edit driver',
          title: 'Edit driver details',
          subtitle:
            'Update only the full name and driving licence metadata for this driver.',
          cancelLabel: 'Cancel',
          saveLabel: 'Save changes',
          savingLabel: 'Saving…',
          noChangesMessage: 'No changes to save.',
          verifiedLicenceChangeWarning:
            'This driver is currently marked Verified. Updating the driver’s name or licence metadata automatically resets verification status to Unverified and requires a fresh manual review.',
          updateSuccessBanner: 'Driver details updated.',
          updateSuccessVerifiedReviewBanner:
            'Driver details updated. Verification status has been reset to Unverified and requires renewed manual review.',
        },
        verificationForm: {
          buttonLabel: 'Verification',
          buttonAriaPrefix: 'Manage verification for',
          title: 'Driver verification',
          manualReviewNotice:
            '“Verified” records an internal manual agency review only and never represents a legal determination of driving eligibility.',
          statusLabel: 'Verification status',
          notesLabel: 'Internal verification notes',
          notesPlaceholder:
            'Private notes for Owner and Manager only (optional)…',
          notesHelper:
            'Visible only to Owners and Managers (never shown to Agents). Max 1,000 characters.',
          clearNotesLabel: 'Clear notes',
          cancelLabel: 'Cancel',
          saveLabel: 'Save verification',
          savingLabel: 'Saving…',
          noChangesMessage: 'No verification changes to save.',
          updateSuccessBanner: 'Driver verification updated.',
        },
        activation: {
          deactivateButtonLabel: 'Deactivate',
          reactivateButtonLabel: 'Reactivate',
          deactivateAriaPrefix: 'Deactivate driver',
          reactivateAriaPrefix: 'Reactivate driver',
          confirmDeactivateTitle: 'Deactivate this authorized driver?',
          confirmDeactivateBody:
            'This driver will no longer be operationally available for rentals. Historical records, audit trail, and verification status are preserved without deletion.',
          confirmDeactivateButton: 'Confirm deactivation',
          cancelLabel: 'Cancel',
          updatingLabel: 'Updating…',
          deactivatedSuccessBanner:
            'Driver deactivated (not operationally available).',
          reactivatedSuccessBanner: 'Driver reactivated.',
        },
      },
    },
  },
};

export const DICTIONARIES: Record<SupportedLocale, Dictionary> = { fr: EN_DICTIONARY, en: EN_DICTIONARY, ar: EN_DICTIONARY };
export const SUPPORTED_LOCALES: readonly SupportedLocale[] = ['en'];
export function getDictionary(_locale: SupportedLocale): Dictionary { return EN_DICTIONARY; }
