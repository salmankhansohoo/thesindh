// Test the LanguageSwitcher filtering logic
const languages = [
    {
        "id": 1,
        "name": "English",
        "native_name": "English",
        "code": "en",
        "locale": "en_US",
        "flag_emoji": "🇺🇸",
        "flag_icon": null,
        "is_rtl": false,
        "is_active": true,
        "is_default": false,
        "is_admin_active": true,
        "is_frontend_active": true,
        "is_admin_default": false,
        "is_frontend_default": false,
        "sort_order": 1,
        "direction": "ltr",
        "css_class": "language lang-en",
        "flag_display": "🇺🇸",
        "created_at": "2025-06-08T07:51:26.000000Z",
        "updated_at": "2025-06-08T20:14:41.000000Z"
    },
    {
        "id": 2,
        "name": "Sindhi",
        "native_name": "سنڌي",
        "code": "sd",
        "locale": "sd_PK",
        "flag_emoji": "🇵🇰",
        "flag_icon": null,
        "is_rtl": true,
        "is_active": true,
        "is_default": false,
        "is_admin_active": true,
        "is_frontend_active": true,
        "is_admin_default": true,
        "is_frontend_default": true,
        "sort_order": 2,
        "direction": "rtl",
        "css_class": "language lang-sd rtl",
        "flag_display": "🇵🇰",
        "created_at": "2025-06-08T07:51:26.000000Z",
        "updated_at": "2025-06-08T20:10:52.000000Z"
    },
    {
        "id": 3,
        "name": "Urdu",
        "native_name": "اردو",
        "code": "ur",
        "locale": "ur_PK",
        "flag_emoji": "🇵🇰",
        "flag_icon": null,
        "is_rtl": true,
        "is_active": true,
        "is_default": true,
        "is_admin_active": true,
        "is_frontend_active": false,
        "is_admin_default": false,
        "is_frontend_default": false,
        "sort_order": 3,
        "direction": "rtl",
        "css_class": "language lang-ur rtl default",
        "flag_display": "🇵🇰",
        "created_at": "2025-06-08T07:51:26.000000Z",
        "updated_at": "2025-06-08T20:10:52.000000Z"
    },
    {
        "id": 4,
        "name": "Arabic",
        "native_name": "العربية",
        "code": "ar",
        "locale": "ar_SA",
        "flag_emoji": "🇸🇦",
        "flag_icon": null,
        "is_rtl": true,
        "is_active": true,
        "is_default": false,
        "is_admin_active": true,
        "is_frontend_active": false,
        "is_admin_default": false,
        "is_frontend_default": false,
        "sort_order": 4,
        "direction": "rtl",
        "css_class": "language lang-ar rtl",
        "flag_display": "🇸🇦",
        "created_at": "2025-06-08T07:51:26.000000Z",
        "updated_at": "2025-06-09T06:37:55.000000Z"
    },
    {
        "id": 5,
        "name": "Hindi",
        "native_name": "हिन्दी",
        "code": "hi",
        "locale": "hi_IN",
        "flag_emoji": "🇮🇳",
        "flag_icon": null,
        "is_rtl": false,
        "is_active": false,
        "is_default": false,
        "is_admin_active": false,
        "is_frontend_active": false,
        "is_admin_default": false,
        "is_frontend_default": false,
        "sort_order": 5,
        "direction": "ltr",
        "css_class": "language lang-hi",
        "flag_display": "🇮🇳",
        "created_at": "2025-06-08T07:51:26.000000Z",
        "updated_at": "2025-06-09T06:37:25.000000Z"
    }
];

// Test Admin Context
console.log("=== TESTING ADMIN CONTEXT (isAdmin = true) ===");
const isAdmin = true;

// Filter languages based on context (admin or frontend)
const activeLanguages = languages.filter(lang => {
    if (!lang.is_active) return false; // First check global activation
    
    if (isAdmin) {
        return lang.is_admin_active; // Then check admin activation
    } else {
        return lang.is_frontend_active; // Then check frontend activation
    }
});

console.log("Filtered Active Languages for Admin:");
activeLanguages.forEach(lang => {
    console.log(`- ${lang.name} (${lang.code}) - Admin Active: ${lang.is_admin_active}, Global Active: ${lang.is_active}, Admin Default: ${lang.is_admin_default}`);
});

// Find appropriate default based on context
const defaultLanguage = isAdmin 
    ? languages.find(lang => lang.is_active && lang.is_admin_active && lang.is_admin_default)
    : languages.find(lang => lang.is_active && lang.is_frontend_active && lang.is_frontend_default);

console.log("\nDefault Language for Admin:");
if (defaultLanguage) {
    console.log(`${defaultLanguage.name} (${defaultLanguage.code})`);
} else {
    console.log("No default language found");
}

console.log("\n=== EXPECTED RESULTS ===");
console.log("Should show: English, Sindhi, Urdu, Arabic");
console.log("Should NOT show: Hindi (not globally active)");
console.log("Should select: Sindhi (admin default)");

console.log("\n=== ACTUAL RESULTS ===");
console.log("Showing:", activeLanguages.map(l => l.name).join(", "));
console.log("Selected:", defaultLanguage ? defaultLanguage.name : "None");
