import type { AgencyRole } from '@/lib/agency/types';
import {
  DEFAULT_TIMEZONE,
  formatTndFromMillimes,
  type SupportedLocale,
} from '@/lib/currency';
import type {
  ComplianceDocumentKey,
  ComplianceStatus,
} from '@/lib/vehicles/compliance';
import type {
  PricingErrorCode,
  PricingLineItem,
  PricingPreviewSuccess,
  SeasonalRateFieldErrors,
} from '@/lib/vehicles/pricing';
import type {
  VehicleCategoryPreset,
  VehicleFieldErrors,
  VehicleFuelType,
  VehicleSortKey,
  VehicleStatus,
  VehicleTransmission,
} from '@/lib/vehicles/types';

export interface VehiclesCopy {
  roles: Record<AgencyRole, string>;
  statuses: Record<VehicleStatus, string>;
  categories: Record<VehicleCategoryPreset, string>;
  transmissions: Record<VehicleTransmission, string>;
  fuels: Record<VehicleFuelType, string>;
  sortOptions: Record<VehicleSortKey, string>;
  complianceStatuses: Record<ComplianceStatus, string>;
  complianceDocuments: Record<
    ComplianceDocumentKey,
    { label: string; shortLabel: string }
  >;
  header: {
    title: string;
    description: string;
    refresh: string;
    refreshAria: string;
    addVehicle: string;
    exportCsv: string;
    exportCsvAria: string;
  };
  migrations: {
    complianceBannerTitle: string;
    complianceBannerPrefix: string;
    complianceBannerSuffix: string;
    pricingBannerTitle: string;
    pricingBannerPrefix: string;
    pricingBannerSuffix: string;
    formPricingPrefix: string;
    formPricingSuffix: string;
    formCompliancePrefix: string;
    formComplianceSuffix: string;
    advancedPricingDisabledTitle: string;
    advancedPricingDisabledPrefix: string;
    advancedPricingDisabledSuffix: string;
    installMigration0005Tooltip: string;
    availableAfterMigration0005: string;
  };
  kpis: {
    totalLabel: string;
    totalNote: string;
    retiredNote: (count: number) => string;
    availableLabel: string;
    availableNote: string;
    rentedLabel: string;
    rentedNote: string;
    maintenanceLabel: string;
    maintenanceNote: string;
  };
  compliance: {
    expiredDocsLabel: string;
    expiringDocsLabel: (days: number) => string;
    onVehiclesCount: (count: number) => string;
    filterActive: string;
    viewExpired: string;
    viewExpiringSoon: string;
    allCompliantBanner: (days: number) => string;
    informationalNotice: string;
    refPrefix: string;
    thresholdLabel: (days: number) => string;
    notProvidedDate: string;
    expiredCountBadge: (count: number) => string;
    expiringCountBadge: (count: number) => string;
  };
  toolbar: {
    searchPlaceholder: string;
    searchAria: string;
    filtersButton: string;
    filtersOpenAria: string;
    filtersSheetTitle: string;
    filtersCloseAria: string;
    statusFilterAria: string;
    allStatuses: string;
    complianceFilterAria: string;
    complianceFilterLabel: string;
    allCompliance: string;
    complianceExpired: string;
    complianceExpiringSoon: (days: number) => string;
    complianceValid: string;
    complianceNotProvided: string;
    categoryFilterAria: string;
    categoryLabel: string;
    allCategories: string;
    transmissionFilterAria: string;
    transmissionLabel: string;
    allTransmissions: string;
    allTransmissionsShort: string;
    fuelFilterAria: string;
    fuelLabel: string;
    allFuels: string;
    allFuelsShort: string;
    sortAria: string;
    sortByLabel: string;
    sortPrefix: string;
    reset: string;
    resetFilters: string;
    applyCount: (count: number) => string;
    countRatio: (shown: number, total: number) => string;
    removeChipAria: (label: string) => string;
  };
  emptyStates: {
    fleetEmptyTitle: string;
    fleetEmptyManageDesc: string;
    fleetEmptyAgentDesc: string;
    addFirstVehicle: string;
    filteredEmptyTitle: string;
    filteredEmptyDesc: string;
  };
  list: {
    colVehicle: string;
    colPlate: string;
    colSpecs: string;
    colOdometer: string;
    colDailyRate: string;
    colCompliance: string;
    colStatus: string;
    colActions: string;
    seatsShort: (count: number) => string;
    seatsFull: (count: number) => string;
    perDayShort: string;
    depositPrefix: string;
    packagesPrefix: string;
    daysShort7: string;
    daysShort30: string;
    details: string;
    edit: string;
    viewVehicleAria: (name: string) => string;
    editVehicleAria: (name: string) => string;
    footerCount: (shown: number, total: number) => string;
    agentReadOnlyFooter: string;
    close: string;
    retry: string;
  };
  feedback: {
    vehicleAdded: (name: string, plate: string) => string;
    vehicleUpdated: (name: string, plate: string) => string;
    vehicleRetired: (plate: string) => string;
    vehicleStatusChanged: (plate: string, statusLabel: string) => string;
    refreshError: string;
    refreshNetworkError: string;
  };
  drawer: {
    closeAria: string;
    expiredBannerTitle: (count: number) => string;
    expiredBannerDesc: string;
    expiringBannerTitle: (count: number, days: number) => string;
    expiringBannerDesc: string;
    sectionCompliance: string;
    sectionSpecs: string;
    sectionNotes: string;
    sectionAudit: string;
    specCategory: string;
    specTransmission: string;
    specFuel: string;
    specSeats: string;
    specOdometer: string;
    specYear: string;
    specVin: string;
    specCurrency: string;
    emptyNotes: string;
    createdAt: string;
    updatedAt: string;
    retireTitle: string;
    retireDesc: string;
    retireConfirm: string;
    reactivateTitle: string;
    reactivateDesc: string;
    reactivateConfirm: string;
    processing: string;
    cancel: string;
    retireButton: string;
    reactivateButton: string;
    agentReadOnlyNotice: string;
    statusUpdateError: string;
    statusUpdateNetworkError: string;
  };
  form: {
    createTitle: string;
    editTitle: string;
    createSubtitle: string;
    closeAria: string;
    fixFieldsError: string;
    saveErrorFallback: string;
    networkError: string;
    sectionIdentification: string;
    fieldPlate: string;
    fieldPlateHelper: string;
    fieldStatus: string;
    fieldBrand: string;
    fieldBrandPlaceholder: string;
    fieldModel: string;
    fieldModelPlaceholder: string;
    fieldYear: string;
    fieldYearHelper: string;
    fieldVin: string;
    fieldVinHelper: string;
    sectionSpecs: string;
    fieldCategory: string;
    fieldTransmission: string;
    fieldFuel: string;
    fieldSeats: string;
    fieldOdometer: string;
    sectionPricing: (currency: string) => string;
    seasonalManagedInDrawer: string;
    fieldDailyRate: (currency: string) => string;
    fieldDailyRateHelper: string;
    fieldDeposit: (currency: string) => string;
    fieldDepositHelper: string;
    fieldWeeklyRate: (currency: string) => string;
    fieldWeeklyRateHelper: string;
    fieldMonthlyRate: (currency: string) => string;
    fieldMonthlyRateHelper: string;
    recordedPreview: (formattedAmount: string) => string;
    recordedForDaysPreview: (formattedAmount: string, days: number) => string;
    sectionCompliance: string;
    datesOnlyNotice: string;
    fieldInsuranceExpiry: string;
    fieldInspectionExpiry: string;
    fieldVignetteExpiry: string;
    fieldNotes: string;
    fieldNotesHelper: string;
    fieldNotesPlaceholder: string;
    saving: string;
    saveChanges: string;
    createVehicle: string;
  };
  pricing: {
    sectionTitle: string;
    editRates: string;
    dailyRate: string;
    deposit: string;
    weeklyPackage: string;
    monthlyPackage: string;
    notDefined: string;
    seasonalRatesTitle: string;
    addPeriod: string;
    editSeasonalTitle: string;
    newSeasonalTitle: string;
    seasonalLabel: string;
    seasonalLabelPlaceholder: string;
    seasonalStartDate: string;
    seasonalEndDate: string;
    seasonalDailyRate: (currency: string) => string;
    seasonalDailyRateHelper: string;
    recordedPerDayPreview: (formattedAmount: string) => string;
    saveRule: string;
    updateRule: string;
    noSeasonalRates: string;
    defaultSeasonalLabel: string;
    active: string;
    inactive: string;
    perDayUnit: string;
    vsStandard: string;
    editSeasonalAria: (name: string) => string;
    deactivateSeasonalAria: (name: string) => string;
    reactivateSeasonalAria: (name: string) => string;
    deactivateTitle: string;
    reactivateTitle: string;
    precedenceSummary: string;
    loadRatesError: string;
    loadRatesNetworkError: string;
    saveRuleError: string;
    saveRuleNetworkError: string;
    toggleRuleError: string;
    toggleRuleNetworkError: string;
    ruleUpdatedFeedback: string;
    ruleCreatedFeedback: string;
    ruleActivatedFeedback: string;
    ruleDeactivatedFeedback: string;
  };
  simulator: {
    title: string;
    intervalMeta: (timeZone: string) => string;
    quickDurationLabel: string;
    presetDays: (days: number) => string;
    pickupDate: string;
    returnDate: string;
    chargedDuration: string;
    daysCount: (days: number) => string;
    standardDailyRate: string;
    deltaVsStandard: string;
    perDayUnit: string;
    perPackageUnit: string;
    indicativeSubtotal: (days: number) => string;
    disclaimer: string;
    errors: Record<PricingErrorCode, string>;
  };
}

const EN_COPY: VehiclesCopy = {
  roles: {
    owner: 'Owner',
    manager: 'Manager',
    agent: 'Agent (read-only)',
  },
  statuses: {
    available: 'Available',
    rented: 'Rented',
    maintenance: 'Maintenance',
    retired: 'Retired',
  },
  categories: {
    economy: 'Economy',
    compact: 'Compact',
    sedan: 'Sedan',
    suv: 'SUV / 4x4',
    utility: 'Utility',
    luxury: 'Luxury',
    minibus: 'Minibus',
  },
  transmissions: {
    manual: 'Manual',
    automatic: 'Automatic',
  },
  fuels: {
    petrol: 'Petrol',
    diesel: 'Diesel',
    hybrid: 'Hybrid',
    electric: 'Electric',
    lpg: 'LPG',
  },
  sortOptions: {
    newest: 'Recently added',
    oldest: 'Oldest first',
    rate_asc: 'Rate: low to high',
    rate_desc: 'Rate: high to low',
    mileage_asc: 'Mileage: low to high',
    mileage_desc: 'Mileage: high to low',
    brand_asc: 'Brand (A–Z)',
    year_desc: 'Year (newest)',
  },
  complianceStatuses: {
    valid: 'Valid',
    expiring_soon: 'Expiring soon',
    expired: 'Expired',
    not_provided: 'Not set',
  },
  complianceDocuments: {
    insurance: { label: 'Insurance', shortLabel: 'Insurance' },
    technical_inspection: {
      label: 'Technical inspection',
      shortLabel: 'Inspection',
    },
    vignette: { label: 'Road tax vignette', shortLabel: 'Vignette' },
  },
  header: {
    title: 'Vehicles',
    description:
      'Manage your fleet inventory, TND pricing packages, security deposits, and administrative compliance deadlines.',
    refresh: 'Refresh',
    refreshAria: 'Refresh fleet inventory',
    addVehicle: 'Add vehicle',
    exportCsv: 'Export CSV',
    exportCsvAria: 'Download visible vehicles as CSV',
  },
  migrations: {
    complianceBannerTitle: 'Compliance migration pending',
    complianceBannerPrefix: 'Apply',
    complianceBannerSuffix:
      'in Supabase SQL Editor to enable saving insurance, technical inspection, and vignette expiry dates. Existing fleet management remains fully operational.',
    pricingBannerTitle: 'Advanced pricing migration pending',
    pricingBannerPrefix: 'Apply',
    pricingBannerSuffix:
      'in Supabase SQL Editor to enable 7/30-day packages and seasonal rates. Daily rates, fleet management, and compliance remain fully operational.',
    formPricingPrefix: 'Supabase migration',
    formPricingSuffix:
      'must be installed before saving 7-day and 30-day packages. Daily rate and deposit remain fully editable.',
    formCompliancePrefix: 'Supabase migration',
    formComplianceSuffix:
      'must be applied before saving these dates. You can leave these fields blank to save the vehicle right now.',
    advancedPricingDisabledTitle: 'Advanced pricing disabled',
    advancedPricingDisabledPrefix: 'Install migration',
    advancedPricingDisabledSuffix:
      'in Supabase to save 7/30-day packages and seasonal rates. Existing daily pricing remains fully active.',
    installMigration0005Tooltip:
      'Install migration 0005 in Supabase to enable this action.',
    availableAfterMigration0005: 'Available after installing migration 0005.',
  },
  kpis: {
    totalLabel: 'Total fleet',
    totalNote: 'Registered vehicles',
    retiredNote: (count) => `Including ${count} retired`,
    availableLabel: 'Available',
    availableNote: 'Ready to rent',
    rentedLabel: 'Rented',
    rentedNote: 'Currently out on hire',
    maintenanceLabel: 'Maintenance',
    maintenanceNote: 'In workshop / service',
  },
  compliance: {
    expiredDocsLabel: 'Expired documents',
    expiringDocsLabel: (days) => `Expiring within ${days} days`,
    onVehiclesCount: (count) =>
      `across ${count} vehicle${count === 1 ? '' : 's'}`,
    filterActive: 'Filter active',
    viewExpired: 'View expired',
    viewExpiringSoon: 'View due soon',
    allCompliantBanner: (days) =>
      `No expired documents or renewals due within ${days} days.`,
    informationalNotice:
      'Informational alert calculated in the agency timezone — does not automatically change the vehicle operational status.',
    refPrefix: 'Ref.',
    thresholdLabel: (days) => `Threshold: ${days}d`,
    notProvidedDate: 'Not provided',
    expiredCountBadge: (count) => `${count} expired`,
    expiringCountBadge: (count) => `${count} due soon`,
  },
  toolbar: {
    searchPlaceholder: 'Search plate, brand, model...',
    searchAria: 'Search fleet',
    filtersButton: 'Filters',
    filtersOpenAria: 'Open filters and sorting',
    filtersSheetTitle: 'Filters & sorting',
    filtersCloseAria: 'Close filters',
    statusFilterAria: 'Filter by operational status',
    allStatuses: 'All',
    complianceFilterAria: 'Filter by compliance deadlines',
    complianceFilterLabel: 'Compliance deadlines',
    allCompliance: 'All compliance',
    complianceExpired: 'Expired documents',
    complianceExpiringSoon: (days) => `Expiring soon (≤ ${days}d)`,
    complianceValid: 'Valid deadlines',
    complianceNotProvided: 'Dates not provided',
    categoryFilterAria: 'Filter by category',
    categoryLabel: 'Category',
    allCategories: 'All categories',
    transmissionFilterAria: 'Filter by transmission',
    transmissionLabel: 'Transmission',
    allTransmissions: 'All transmissions',
    allTransmissionsShort: 'All',
    fuelFilterAria: 'Filter by fuel type',
    fuelLabel: 'Fuel',
    allFuels: 'All fuel types',
    allFuelsShort: 'All',
    sortAria: 'Sort vehicles',
    sortByLabel: 'Sort by',
    sortPrefix: 'Sort:',
    reset: 'Reset',
    resetFilters: 'Reset filters',
    applyCount: (count) => `Show ${count} vehicle${count === 1 ? '' : 's'}`,
    countRatio: (shown, total) =>
      `${shown} of ${total} vehicle${total === 1 ? '' : 's'}`,
    removeChipAria: (label) => `Remove filter ${label}`,
  },
  emptyStates: {
    fleetEmptyTitle: 'No vehicles in your fleet',
    fleetEmptyManageDesc:
      'Your agency has no vehicles recorded in Supabase yet. Add your first vehicle to start building your inventory.',
    fleetEmptyAgentDesc:
      'Your agency has no vehicles recorded yet. Ask an Owner or Manager to add vehicles to the fleet.',
    addFirstVehicle: 'Add first vehicle',
    filteredEmptyTitle: 'No vehicles match your filters',
    filteredEmptyDesc:
      'Adjust your search terms or reset active filters to view your full fleet.',
  },
  list: {
    colVehicle: 'Vehicle',
    colPlate: 'License plate',
    colSpecs: 'Specifications',
    colOdometer: 'Mileage',
    colDailyRate: 'Daily rate',
    colCompliance: 'Compliance',
    colStatus: 'Status',
    colActions: 'Actions',
    seatsShort: (count) => `${count} seats`,
    seatsFull: (count) => `${count} seats`,
    perDayShort: '/d',
    depositPrefix: 'Deposit:',
    packagesPrefix: 'Packages',
    daysShort7: '7d',
    daysShort30: '30d',
    details: 'Details',
    edit: 'Edit',
    viewVehicleAria: (name) => `View details for ${name}`,
    editVehicleAria: (name) => `Edit ${name}`,
    footerCount: (shown, total) =>
      `Showing ${shown} of ${total} vehicle${total === 1 ? '' : 's'}`,
    agentReadOnlyFooter: 'Read-only mode (Agent)',
    close: 'Close',
    retry: 'Retry',
  },
  feedback: {
    vehicleAdded: (name, plate) =>
      `Vehicle ${name} (${plate}) added to the fleet.`,
    vehicleUpdated: (name, plate) => `Updated ${name} (${plate}).`,
    vehicleRetired: (plate) =>
      `Vehicle ${plate} has been retired from active service.`,
    vehicleStatusChanged: (plate, statusLabel) =>
      `Vehicle ${plate} status is now “${statusLabel}”.`,
    refreshError: 'Unable to refresh the vehicle list from Supabase.',
    refreshNetworkError: 'Network error while loading vehicles.',
  },
  drawer: {
    closeAria: 'Close vehicle details',
    expiredBannerTitle: (count) =>
      count === 1
        ? '1 administrative deadline expired'
        : `${count} administrative deadlines expired`,
    expiredBannerDesc:
      'Check the corresponding documents and update the expiry date after renewal. The operational vehicle status is not altered automatically.',
    expiringBannerTitle: (count, days) =>
      count === 1
        ? `1 deadline expiring within ${days} days`
        : `${count} deadlines expiring within ${days} days`,
    expiringBannerDesc:
      'Plan the renewal ahead of the expiry date to avoid service disruption.',
    sectionCompliance: 'Administrative deadlines',
    sectionSpecs: 'Technical specifications',
    sectionNotes: 'Internal notes',
    sectionAudit: 'Record history',
    specCategory: 'Category',
    specTransmission: 'Transmission',
    specFuel: 'Fuel',
    specSeats: 'Seats',
    specOdometer: 'Mileage',
    specYear: 'Year',
    specVin: 'Chassis number (VIN)',
    specCurrency: 'Currency',
    emptyNotes: 'No internal notes recorded for this vehicle.',
    createdAt: 'Created',
    updatedAt: 'Last updated',
    retireTitle: 'Confirm retiring this vehicle from the active fleet?',
    retireDesc:
      'The vehicle will switch to “Retired” without permanent deletion so your agency history stays intact.',
    retireConfirm: 'Confirm retirement',
    reactivateTitle: 'Return this vehicle to Available status?',
    reactivateDesc:
      'The vehicle will appear again in your active fleet as “Available”.',
    reactivateConfirm: 'Confirm reactivation',
    processing: 'Processing...',
    cancel: 'Cancel',
    retireButton: 'Retire vehicle',
    reactivateButton: 'Reactivate',
    agentReadOnlyNotice:
      'Read-only access (Agent role). Only Owners and Managers can modify vehicles.',
    statusUpdateError: 'Unable to update vehicle status.',
    statusUpdateNetworkError: 'Network error while updating vehicle status.',
  },
  form: {
    createTitle: 'Add vehicle',
    editTitle: 'Edit vehicle',
    createSubtitle:
      'Enter the technical specifications and pricing rules for this vehicle.',
    closeAria: 'Close modal',
    fixFieldsError: 'Please fix the highlighted fields below.',
    saveErrorFallback: 'Unable to save the vehicle. Please try again.',
    networkError: 'Network error while communicating with the server.',
    sectionIdentification: 'Vehicle identification',
    fieldPlate: 'License plate',
    fieldPlateHelper: 'Unique within your agency (e.g. 214 TU 4821).',
    fieldStatus: 'Operational status',
    fieldBrand: 'Brand',
    fieldBrandPlaceholder: 'Peugeot, Hyundai, Renault...',
    fieldModel: 'Model',
    fieldModelPlaceholder: '208, i20, Duster...',
    fieldYear: 'Year',
    fieldYearHelper: 'Between 1980 and 2100 (optional).',
    fieldVin: 'Chassis number (VIN)',
    fieldVinHelper: 'Optional, up to 32 characters.',
    sectionSpecs: 'Technical specifications',
    fieldCategory: 'Category',
    fieldTransmission: 'Transmission',
    fieldFuel: 'Fuel type',
    fieldSeats: 'Seats',
    fieldOdometer: 'Mileage (km)',
    sectionPricing: (currency) => `Pricing (${currency}, 3-decimal precision)`,
    seasonalManagedInDrawer: 'Seasonal rates are managed in the vehicle drawer',
    fieldDailyRate: (currency) => `Daily rate (${currency})`,
    fieldDailyRateHelper: 'e.g. 120.000 or 95.500',
    fieldDeposit: (currency) => `Security deposit (${currency})`,
    fieldDepositHelper: 'e.g. 1500.000 (defaults to 0)',
    fieldWeeklyRate: (currency) => `7-day package (${currency})`,
    fieldWeeklyRateHelper: 'Optional · fixed rate for 7 standard days',
    fieldMonthlyRate: (currency) => `30-day package (${currency})`,
    fieldMonthlyRateHelper: 'Optional · fixed rate for 30 standard days',
    recordedPreview: (amount) => `Stored as: ${amount}`,
    recordedForDaysPreview: (amount, days) =>
      `Stored as: ${amount} for ${days} days`,
    sectionCompliance: 'Administrative deadlines (optional)',
    datesOnlyNotice: 'Dates only · no document upload required',
    fieldInsuranceExpiry: 'Insurance expiry',
    fieldInspectionExpiry: 'Technical inspection expiry',
    fieldVignetteExpiry: 'Vignette expiry',
    fieldNotes: 'Internal notes',
    fieldNotesHelper:
      'Condition remarks, included equipment, or operational notes (optional).',
    fieldNotesPlaceholder:
      'e.g. Built-in GPS, child seat available upon request...',
    saving: 'Saving...',
    saveChanges: 'Save changes',
    createVehicle: 'Create vehicle',
  },
  pricing: {
    sectionTitle: 'Pricing',
    editRates: 'Edit rates',
    dailyRate: 'Daily rate',
    deposit: 'Deposit',
    weeklyPackage: '7-day package',
    monthlyPackage: '30-day package',
    notDefined: 'Not set',
    seasonalRatesTitle: 'Seasonal rates',
    addPeriod: 'Add period',
    editSeasonalTitle: 'Edit seasonal rate',
    newSeasonalTitle: 'New seasonal rate',
    seasonalLabel: 'Label (optional)',
    seasonalLabelPlaceholder: 'e.g. Summer high season, School holidays...',
    seasonalStartDate: 'Start date (inclusive)',
    seasonalEndDate: 'End date (inclusive)',
    seasonalDailyRate: (currency) => `Seasonal daily rate (${currency})`,
    seasonalDailyRateHelper: 'e.g. 165.000 (3-decimal precision)',
    recordedPerDayPreview: (amount) => `Stored as: ${amount} / day`,
    saveRule: 'Save rule',
    updateRule: 'Update rule',
    noSeasonalRates: 'No seasonal rates configured for this vehicle.',
    defaultSeasonalLabel: 'Seasonal period',
    active: 'Active',
    inactive: 'Inactive',
    perDayUnit: '/ d',
    vsStandard: 'vs std.',
    editSeasonalAria: (name) => `Edit seasonal rate ${name}`,
    deactivateSeasonalAria: (name) => `Deactivate seasonal rate ${name}`,
    reactivateSeasonalAria: (name) => `Reactivate seasonal rate ${name}`,
    deactivateTitle: 'Deactivate',
    reactivateTitle: 'Reactivate',
    precedenceSummary:
      'Active seasonal rates apply day by day on their inclusive dates and take priority over the standard daily rate. 7-day and 30-day packages apply only to contiguous standard days—never crossing a seasonal period—picking the lowest-cost combination.',
    loadRatesError: 'Unable to load seasonal rates for this vehicle.',
    loadRatesNetworkError: 'Network error while loading seasonal rates.',
    saveRuleError: 'Unable to save this seasonal rate.',
    saveRuleNetworkError: 'Network error while saving the seasonal rate.',
    toggleRuleError: 'Unable to change the status of this seasonal rate.',
    toggleRuleNetworkError: 'Network error while updating the seasonal rate.',
    ruleUpdatedFeedback: 'Seasonal rate updated.',
    ruleCreatedFeedback: 'New seasonal rate saved.',
    ruleActivatedFeedback: 'Seasonal rate reactivated.',
    ruleDeactivatedFeedback: 'Seasonal rate deactivated.',
  },
  simulator: {
    title: 'Rate simulator',
    intervalMeta: (tz) => `Interval [pickup, return) · ${tz}`,
    quickDurationLabel: 'Quick duration',
    presetDays: (days) => `${days}d`,
    pickupDate: 'Pickup date',
    returnDate: 'Return date (excluded)',
    chargedDuration: 'Charged duration',
    daysCount: (days) => `${days} ${days === 1 ? 'day' : 'days'}`,
    standardDailyRate: 'Std. daily rate',
    deltaVsStandard: 'Diff. vs std.',
    perDayUnit: '/ d',
    perPackageUnit: '/ pkg',
    indicativeSubtotal: (days) =>
      `Indicative subtotal (${days} ${days === 1 ? 'day' : 'days'})`,
    disclaimer:
      'Indicative simulation — excludes deposit, applicable taxes, and extra charges.',
    errors: {
      invalid_pickup_date: 'Enter a valid pickup date (YYYY-MM-DD).',
      invalid_return_date: 'Enter a valid return date (YYYY-MM-DD).',
      invalid_date_range:
        'Return date must be strictly after pickup date (at least 1 charged day).',
      range_too_long:
        'Simulation duration cannot exceed 3,650 days (10 years).',
      invalid_vehicle_rates:
        'Vehicle rates must be valid non-negative integer millimes.',
      invalid_seasonal_rule:
        'An active seasonal pricing rule contains invalid dates or rate.',
      overlapping_seasonal_rules:
        'Active seasonal pricing conflict: two active periods overlap.',
    },
  },
};

const VEHICLES_COPY_BY_LOCALE: Record<SupportedLocale, VehiclesCopy> = { fr: EN_COPY, en: EN_COPY, ar: EN_COPY };

export function getVehiclesCopy(_locale: SupportedLocale = 'en'): VehiclesCopy { return EN_COPY; }

export function getLocalizedVehicleCategoryLabel(
  category: string,
  locale: SupportedLocale = 'fr'
): string {
  const copy = getVehiclesCopy(locale);
  const normalized = category.trim().toLowerCase() as VehicleCategoryPreset;
  if (normalized in copy.categories) {
    return copy.categories[normalized];
  }
  return category.trim() || copy.categories.compact;
}

const ISO_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

/**
 * Formats an ISO YYYY-MM-DD date consistently as DD/MM/YYYY (or localized "Not provided" when null).
 */
export function formatIsoDateLocalized(
  isoDate: string | null | undefined,
  locale: SupportedLocale = 'fr'
): string {
  const copy = getVehiclesCopy(locale);
  if (!isoDate) return copy.compliance.notProvidedDate;
  const match = ISO_DATE_PATTERN.exec(isoDate);
  if (!match) return isoDate;
  return `${match[3]}/${match[2]}/${match[1]}`;
}

/**
 * Formats signed remaining days relative to agency today in FR / EN / AR.
 */
export function formatComplianceRelativeDaysLocalized(
  daysRemaining: number | null,
  locale: SupportedLocale = 'fr'
): string {
  const copy = getVehiclesCopy(locale);
  if (daysRemaining === null) return copy.compliance.notProvidedDate;

  if (locale === 'en') {
    if (daysRemaining < 0) {
      const overdue = Math.abs(daysRemaining);
      return overdue === 1
        ? 'Expired 1 day ago'
        : `Expired ${overdue} days ago`;
    }
    if (daysRemaining === 0) return 'Expires today';
    if (daysRemaining === 1) return 'Expires tomorrow';
    return `In ${daysRemaining} days`;
  }

  if (locale === 'ar') {
    if (daysRemaining < 0) {
      const overdue = Math.abs(daysRemaining);
      return overdue === 1 ? 'منتهية منذ يوم واحد' : `منتهية منذ ${overdue} يوم`;
    }
    if (daysRemaining === 0) return 'تنتهي اليوم';
    if (daysRemaining === 1) return 'تنتهي غداً';
    return `خلال ${daysRemaining} يوم`;
  }

  // French default
  if (daysRemaining < 0) {
    const overdue = Math.abs(daysRemaining);
    return overdue === 1
      ? 'Expiré depuis 1 jour'
      : `Expiré depuis ${overdue} jours`;
  }
  if (daysRemaining === 0) return 'Expire aujourd’hui';
  if (daysRemaining === 1) return 'Expire demain';
  return `Dans ${daysRemaining} jours`;
}

/**
 * Formats signed TND delta with exact 3-decimal precision.
 */
export function formatSignedDeltaTndLocalized(
  deltaMinor: number,
  locale: SupportedLocale = 'fr'
): string {
  if (deltaMinor === 0) {
    return formatTndFromMillimes(0, locale);
  }
  const sign = deltaMinor > 0 ? '+' : '−';
  return `${sign}${formatTndFromMillimes(Math.abs(deltaMinor), locale)}`;
}

/**
 * Formats odometer kilometers with Western digits for tabular clarity across FR/EN/AR.
 */
export function formatOdometerLocalized(
  km: number,
  locale: SupportedLocale = 'fr'
): string {
  const intlLocale =
    locale === 'en' ? 'en-US' : locale === 'ar' ? 'fr-TN' : 'fr-TN';
  return new Intl.NumberFormat(intlLocale).format(km);
}

/**
 * Formats an ISO timestamp in the agency timezone for the selected UI locale.
 */
export function formatDateTimeLocalized(
  iso: string,
  timeZone: string,
  locale: SupportedLocale = 'fr'
): string {
  const intlLocale =
    locale === 'en' ? 'en-GB' : locale === 'ar' ? 'ar-TN' : 'fr-TN';
  try {
    return new Intl.DateTimeFormat(intlLocale, {
      dateStyle: 'medium',
      timeStyle: 'short',
      timeZone: timeZone || DEFAULT_TIMEZONE,
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

/**
 * Localizes pricing simulator line item labels while preserving user-entered seasonal rule names verbatim.
 */
export function getLocalizedLineItemLabel(
  item: PricingLineItem,
  locale: SupportedLocale = 'fr'
): string {
  const copy = getVehiclesCopy(locale);
  switch (item.kind) {
    case 'monthly_package':
      return copy.pricing.monthlyPackage;
    case 'weekly_package':
      return copy.pricing.weeklyPackage;
    case 'daily_standard':
      return locale === 'en'
        ? 'Standard daily rate'
        : locale === 'ar'
          ? 'السعر اليومي القياسي'
          : 'Tarif journalier standard';
    case 'daily_seasonal': {
      const base =
        locale === 'en'
          ? 'Seasonal rate'
          : locale === 'ar'
            ? 'تعريفة موسمية'
            : 'Tarif saisonnier';
      return item.ruleLabel ? `${base} — ${item.ruleLabel}` : base;
    }
  }
}

/**
 * Builds localized pricing explanation bullets from structured preview output
 * without modifying the deterministic pricing calculation engine.
 */
export function buildLocalizedAppliedRulesExplanation(
  preview: PricingPreviewSuccess,
  locale: SupportedLocale = 'fr'
): string[] {
  if (locale === 'fr') {
    return [...preview.appliedRulesExplanation];
  }

  const lines: string[] = [];
  const start = formatIsoDateLocalized(preview.pickupDate, locale);
  const end = formatIsoDateLocalized(preview.lastChargedDateInclusive, locale);

  if (locale === 'en') {
    lines.push(
      `Period charged: ${preview.chargedDays} ${preview.chargedDays === 1 ? 'day' : 'days'} (${start} → ${end}, return date excluded).`
    );

    if (preview.seasonalDays > 0) {
      lines.push(
        `${preview.seasonalDays} seasonal ${preview.seasonalDays === 1 ? 'day' : 'days'} charged at the active seasonal daily rate.`
      );
    }

    if (
      preview.appliedPackages.monthlyCount > 0 ||
      preview.appliedPackages.weeklyCount > 0
    ) {
      const parts: string[] = [];
      if (preview.appliedPackages.monthlyCount > 0) {
        parts.push(`${preview.appliedPackages.monthlyCount} × 30-day package`);
      }
      if (preview.appliedPackages.weeklyCount > 0) {
        parts.push(`${preview.appliedPackages.weeklyCount} × 7-day package`);
      }
      if (preview.appliedPackages.standardDailyCount > 0) {
        parts.push(
          `${preview.appliedPackages.standardDailyCount} standard ${preview.appliedPackages.standardDailyCount === 1 ? 'day' : 'days'}`
        );
      }
      lines.push(
        `Standard days optimized using the lowest-cost combination: ${parts.join(' + ')}.`
      );
    } else if (preview.standardDays > 0) {
      lines.push(
        `${preview.standardDays} standard ${preview.standardDays === 1 ? 'day' : 'days'} charged at ${formatTndFromMillimes(preview.standardDailyRateMinor, 'en')} / day.`
      );
    }

    if (preview.seasonalDays > 0 && preview.standardDays > 0) {
      lines.push(
        '7-day and 30-day packages apply only to contiguous standard blocks and never cross seasonal dates.'
      );
    }
    return lines;
  }

  // Arabic
  lines.push(
    `الفترة المحتسبة: ${preview.chargedDays} ${preview.chargedDays === 1 ? 'يوم' : 'أيام'} (${start} ← ${end}، تاريخ الإرجاع غير مشمول).`
  );

  if (preview.seasonalDays > 0) {
    lines.push(
      `${preview.seasonalDays} ${preview.seasonalDays === 1 ? 'يوم موسمي' : 'أيام موسمية'} محتسبة بالتعريفة الموسمية النشطة.`
    );
  }

  if (
    preview.appliedPackages.monthlyCount > 0 ||
    preview.appliedPackages.weeklyCount > 0
  ) {
    const parts: string[] = [];
    if (preview.appliedPackages.monthlyCount > 0) {
      parts.push(`${preview.appliedPackages.monthlyCount} × باقة 30 يوماً`);
    }
    if (preview.appliedPackages.weeklyCount > 0) {
      parts.push(`${preview.appliedPackages.weeklyCount} × باقة 7 أيام`);
    }
    if (preview.appliedPackages.standardDailyCount > 0) {
      parts.push(`${preview.appliedPackages.standardDailyCount} يوم قياسي`);
    }
    lines.push(
      `تم تحسين الأيام القياسية باختيار التركيبة الأقل كلفة: ${parts.join(' + ')}.`
    );
  } else if (preview.standardDays > 0) {
    lines.push(
      `${preview.standardDays} ${preview.standardDays === 1 ? 'يوم قياسي' : 'أيام قياسية'} بسعر ${formatTndFromMillimes(preview.standardDailyRateMinor, 'ar')} / يوم.`
    );
  }

  if (preview.seasonalDays > 0 && preview.standardDays > 0) {
    lines.push(
      'تُطبق باقات 7 و30 يوماً فقط على الأيام القياسية المتصلة ولا تعبر أبداً التواريخ الموسمية.'
    );
  }

  return lines;
}

const KNOWN_VALIDATION_TRANSLATIONS: Record<
  string,
  { en: string; ar: string }
> = {
  'Le numéro d’immatriculation est obligatoire.': {
    en: 'License plate is required.',
    ar: 'لوحة الترقيم إلزامية.',
  },
  'L’immatriculation doit contenir entre 2 et 32 caractères.': {
    en: 'License plate must be between 2 and 32 characters.',
    ar: 'يجب أن تحتوي لوحة الترقيم على 2 إلى 32 حرفاً.',
  },
  'La marque est obligatoire.': {
    en: 'Brand is required.',
    ar: 'الماركة إلزامية.',
  },
  'La marque ne doit pas dépasser 60 caractères.': {
    en: 'Brand cannot exceed 60 characters.',
    ar: 'لا يمكن أن تتجاوز الماركة 60 حرفاً.',
  },
  'Le modèle est obligatoire.': {
    en: 'Model is required.',
    ar: 'الموديل إلزامي.',
  },
  'Le modèle ne doit pas dépasser 60 caractères.': {
    en: 'Model cannot exceed 60 characters.',
    ar: 'لا يمكن أن يتجاوز الموديل 60 حرفاً.',
  },
  'Le numéro de châssis (VIN) ne doit pas dépasser 32 caractères.': {
    en: 'Chassis number (VIN) cannot exceed 32 characters.',
    ar: 'لا يمكن أن يتجاوز رقم الهيكل (VIN) 32 حرفاً.',
  },
  'L’année doit être un entier compris entre 1980 et 2100.': {
    en: 'Year must be a whole number between 1980 and 2100.',
    ar: 'يجب أن تكون السنة عدداً صحيحاً بين 1980 و2100.',
  },
  'La catégorie doit contenir entre 2 et 40 caractères.': {
    en: 'Category must be between 2 and 40 characters.',
    ar: 'يجب أن تحتوي الفئة على 2 إلى 40 حرفاً.',
  },
  'Type de transmission invalide.': {
    en: 'Invalid transmission type.',
    ar: 'نوع ناقل الحركة غير صالح.',
  },
  'Type de carburant invalide.': {
    en: 'Invalid fuel type.',
    ar: 'نوع الوقود غير صالح.',
  },
  'Le nombre de places doit être compris entre 1 et 20.': {
    en: 'Number of seats must be between 1 and 20.',
    ar: 'يجب أن يكون عدد المقاعد بين 1 و20.',
  },
  'Le kilométrage doit être un entier positif ou nul (max 5 000 000 km).': {
    en: 'Mileage must be a non-negative integer (max 5,000,000 km).',
    ar: 'يجب أن يكون العداد عدداً صحيحاً غير سالب (الحد الأقصى 5,000,000 كم).',
  },
  'Indiquez un tarif journalier valide positif en TND (max 3 décimales).': {
    en: 'Enter a valid non-negative daily rate in TND (up to 3 decimals).',
    ar: 'أدخل سعراً يومياً صحيحاً غير سالب بالدينار التونسي (حتى 3 أرقام عشرية).',
  },
  'Indiquez un forfait 7 jours valide positif ou nul en TND (max 3 décimales).': {
    en: 'Enter a valid 7-day package rate in TND (up to 3 decimals).',
    ar: 'أدخل سعر باقة 7 أيام صحيحاً بالدينار التونسي (حتى 3 أرقام عشرية).',
  },
  'Indiquez un forfait 30 jours valide positif ou nul en TND (max 3 décimales).':
    {
      en: 'Enter a valid 30-day package rate in TND (up to 3 decimals).',
      ar: 'أدخل سعر باقة 30 يوماً صحيحاً بالدينار التونسي (حتى 3 أرقام عشرية).',
    },
  'Indiquez une caution valide positive ou nulle en TND (max 3 décimales).': {
    en: 'Enter a valid non-negative deposit in TND (up to 3 decimals).',
    ar: 'أدخل مبلغ ضمان صحيحاً غير سالب بالدينار التونسي (حتى 3 أرقام عشرية).',
  },
  'Statut opérationnel invalide.': {
    en: 'Invalid operational status.',
    ar: 'الحالة التشغيلية غير صالحة.',
  },
  'Les notes ne doivent pas dépasser 2 000 caractères.': {
    en: 'Notes cannot exceed 2,000 characters.',
    ar: 'لا يمكن أن تتجاوز الملاحظات 2,000 حرف.',
  },
  'Indiquez une date d’assurance valide au format AAAA-MM-JJ (1980–2100).': {
    en: 'Enter a valid insurance expiry date (YYYY-MM-DD, 1980–2100).',
    ar: 'أدخل تاريخ انتهاء تأمين صحيحاً بصيغة YYYY-MM-DD (1980–2100).',
  },
  'Indiquez une date de visite technique valide au format AAAA-MM-JJ (1980–2100).':
    {
      en: 'Enter a valid technical inspection date (YYYY-MM-DD, 1980–2100).',
      ar: 'أدخل تاريخ فحص فني صحيحاً بصيغة YYYY-MM-DD (1980–2100).',
    },
  'Indiquez une date de vignette valide au format AAAA-MM-JJ (1980–2100).': {
    en: 'Enter a valid vignette expiry date (YYYY-MM-DD, 1980–2100).',
    ar: 'أدخل تاريخ معلوم جولان صحيحاً بصيغة YYYY-MM-DD (1980–2100).',
  },
  'Le libellé ne doit pas dépasser 80 caractères.': {
    en: 'Label cannot exceed 80 characters.',
    ar: 'لا يمكن أن تتجاوز التسمية 80 حرفاً.',
  },
  'Indiquez une date de début valide au format AAAA-MM-JJ.': {
    en: 'Enter a valid start date (YYYY-MM-DD).',
    ar: 'أدخل تاريخ بداية صحيحاً (YYYY-MM-DD).',
  },
  'Indiquez une date de fin valide au format AAAA-MM-JJ.': {
    en: 'Enter a valid end date (YYYY-MM-DD).',
    ar: 'أدخل تاريخ نهاية صحيحاً (YYYY-MM-DD).',
  },
  'La date de fin doit être postérieure ou égale à la date de début.': {
    en: 'End date must be on or after the start date.',
    ar: 'يجب أن يكون تاريخ النهاية مساوياً أو لاحقاً لتاريخ البداية.',
  },
  'Indiquez un tarif saisonnier valide positif ou nul en TND (max 3 décimales).':
    {
      en: 'Enter a valid non-negative seasonal rate in TND (up to 3 decimals).',
      ar: 'أدخل سعراً موسمياً صحيحاً غير سالب بالدينار التونسي (حتى 3 أرقام عشرية).',
    },
  'État d’activation invalide.': {
    en: 'Invalid active status.',
    ar: 'حالة التفعيل غير صالحة.',
  },
  'Chevauchement avec une autre règle saisonnière active.': {
    en: 'Overlaps with another active seasonal rule.',
    ar: 'تداخل مع قاعدة موسمية نشطة أخرى.',
  },
  'Ajustez les dates ou désactivez d’abord la règle en conflit.': {
    en: 'Adjust the dates or deactivate the conflicting rule first.',
    ar: 'عدّل التواريخ أو عطّل القاعدة المتعارضة أولاً.',
  },
};

export function localizeValidationMessage(
  message: string | undefined,
  locale: SupportedLocale = 'fr'
): string | undefined {
  if (!message || locale === 'fr') return message;
  const translated = KNOWN_VALIDATION_TRANSLATIONS[message];
  if (!translated) return message;
  return locale === 'ar' ? translated.ar : translated.en;
}

export function localizeVehicleFieldErrors(
  errors: VehicleFieldErrors,
  locale: SupportedLocale = 'fr'
): VehicleFieldErrors {
  if (locale === 'fr') return errors;
  const localized: VehicleFieldErrors = {};
  for (const [key, value] of Object.entries(errors)) {
    if (value) {
      localized[key as keyof VehicleFieldErrors] = localizeValidationMessage(
        value,
        locale
      );
    }
  }
  return localized;
}

export function localizeSeasonalFieldErrors(
  errors: SeasonalRateFieldErrors,
  locale: SupportedLocale = 'fr'
): SeasonalRateFieldErrors {
  if (locale === 'fr') return errors;
  const localized: SeasonalRateFieldErrors = {};
  for (const [key, value] of Object.entries(errors)) {
    if (value) {
      localized[key as keyof SeasonalRateFieldErrors] =
        localizeValidationMessage(value, locale);
    }
  }
  return localized;
}
