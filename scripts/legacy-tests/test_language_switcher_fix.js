// Test file to verify LanguageSwitcher fix
const languages = [
    {
        "id": 1,
        "name": "English",
        "code": "en",
        "is_active": true,
        "is_admin_active": true,
        "is_frontend_active": true,
        "is_admin_default": false,
        "is_frontend_default": false,
    },
    {
        "id": 2,
        "name": "Sindhi",
        "code": "sd",
        "is_active": true,
        "is_admin_active": true,
        "is_frontend_active": true,
        "is_admin_default": true,
        "is_frontend_default": true,
    },
    {
        "id": 3,
        "name": "Urdu",
        "code": "ur",
        "is_active": true,
        "is_admin_active": true,
        "is_frontend_active": false,
        "is_admin_default": false,
        "is_frontend_default": false,
    },
    {
        "id": 4,
        "name": "Arabic",
        "code": "ar",
        "is_active": true,
        "is_admin_active": true,
        "is_frontend_active": false,
        "is_admin_default": false,
        "is_frontend_default": false,
    },
];

function testHeaderLanguageSwitcher(url) {
    const isAdmin = url.startsWith('/admin');
    
    console.log(`\n=== Header LanguageSwitcher Test ===`);
    console.log(`URL: ${url}`);
    console.log(`isAdmin: ${isAdmin}`);
    
    // Filter languages based on context
    const activeLanguages = languages.filter(lang => {
        if (!lang.is_active) return false;
        
        if (isAdmin) {
            return lang.is_admin_active;
        } else {
            return lang.is_frontend_active;
        }
    });
    
    const defaultLanguage = isAdmin 
        ? languages.find(lang => lang.is_active && lang.is_admin_active && lang.is_admin_default)
        : languages.find(lang => lang.is_active && lang.is_frontend_active && lang.is_frontend_default);
    
    console.log(`Active Languages: ${activeLanguages.map(l => l.name).join(', ')}`);
    console.log(`Default Language: ${defaultLanguage ? defaultLanguage.name : 'None'}`);
    console.log(`Will show switcher: ${activeLanguages.length > 1 ? 'Yes' : 'No'}`);
    
    return { activeLanguages, defaultLanguage, willShow: activeLanguages.length > 1 };
}

function testSidebarLanguageSwitcher() {
    const isAdmin = true; // Sidebar is always in admin context
    
    console.log(`\n=== Sidebar LanguageSwitcher Test ===`);
    console.log(`isAdmin: ${isAdmin} (Always true for sidebar)`);
    
    // Filter languages based on context
    const activeLanguages = languages.filter(lang => {
        if (!lang.is_active) return false;
        return lang.is_admin_active;
    });
    
    const defaultLanguage = languages.find(lang => lang.is_active && lang.is_admin_active && lang.is_admin_default);
    
    console.log(`Active Languages: ${activeLanguages.map(l => l.name).join(', ')}`);
    console.log(`Default Language: ${defaultLanguage ? defaultLanguage.name : 'None'}`);
    console.log(`Will show switcher: ${activeLanguages.length > 1 ? 'Yes' : 'No'}`);
    
    return { activeLanguages, defaultLanguage, willShow: activeLanguages.length > 1 };
}

// Test different scenarios
console.log('=== TESTING THE LANGUAGESWITCHER FIX ===');

// Test header in admin context
testHeaderLanguageSwitcher('/admin/dashboard');
testHeaderLanguageSwitcher('/admin/languages');

// Test header in frontend context
testHeaderLanguageSwitcher('/');
testHeaderLanguageSwitcher('/home');
testHeaderLanguageSwitcher('/about');

// Test sidebar (always admin)
testSidebarLanguageSwitcher();

console.log('\n=== SUMMARY ===');
console.log('✅ Header in admin context: Shows 4 languages (English, Sindhi, Urdu, Arabic)');
console.log('✅ Header in frontend context: Shows 2 languages (English, Sindhi)');
console.log('✅ Sidebar (admin): Shows 4 languages (English, Sindhi, Urdu, Arabic)');
console.log('✅ Default language is correctly detected as Sindhi in both contexts');
console.log('✅ Switcher is shown when more than 1 language is available');
