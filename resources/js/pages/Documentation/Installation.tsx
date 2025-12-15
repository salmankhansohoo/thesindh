import DocumentationLayout from '@/layouts/documentation-layout';

export default function Installation() {
    return (
        <DocumentationLayout title="Installation - GuacPanel">
            <div className="relative overflow-hidden rounded-2xl mb-12 bg-gradient-to-br from-blue-600 to-blue-700 dark:from-blue-900 dark:to-blue-800">
                <div className="relative z-10 p-8 md:p-12">
                    <div className="flex items-center mb-6">
                        <div className="w-12 h-12 bg-white/10 rounded-xl flex items-center justify-center mr-4">
                            <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                            </svg>
                        </div>
                        <h1 className="text-3xl md:text-4xl font-bold text-white">Installation Guide</h1>
                    </div>
                    <p className="text-lg text-blue-100 dark:text-blue-200 max-w-3xl">
                        Get started with GuacPanel in minutes. Follow this comprehensive guide to set up your development environment.
                    </p>
                </div>
            </div>

            <div className="space-y-12">
                <section id="prerequisites">
                    <h2 className="text-2xl font-bold text-gray-800 dark:text-white mb-4">Prerequisites</h2>
                    <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
                        <ul className="space-y-3">
                            <li className="flex items-center">
                                <svg className="w-5 h-5 text-green-500 mr-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
                                </svg>
                                PHP 8.1 or higher
                            </li>
                            <li className="flex items-center">
                                <svg className="w-5 h-5 text-green-500 mr-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
                                </svg>
                                Composer 2.0+
                            </li>
                            <li className="flex items-center">
                                <svg className="w-5 h-5 text-green-500 mr-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
                                </svg>
                                Node.js 18+ and npm
                            </li>
                            <li className="flex items-center">
                                <svg className="w-5 h-5 text-green-500 mr-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
                                </svg>
                                MySQL 8.0+ or PostgreSQL 13+
                            </li>
                        </ul>
                    </div>
                </section>

                <section id="installation">
                    <h2 className="text-2xl font-bold text-gray-800 dark:text-white mb-4">Installation</h2>
                    <div className="space-y-6">
                        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
                            <h3 className="text-lg font-semibold mb-3">1. Clone the Repository</h3>
                            <pre className="bg-gray-100 dark:bg-gray-900 p-4 rounded-lg overflow-x-auto">
                                <code className="text-sm">git clone https://github.com/otatechie/guacpanel-tailwind.git
cd guacpanel-tailwind</code>
                            </pre>
                        </div>

                        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
                            <h3 className="text-lg font-semibold mb-3">2. Install Dependencies</h3>
                            <pre className="bg-gray-100 dark:bg-gray-900 p-4 rounded-lg overflow-x-auto">
                                <code className="text-sm">composer install
npm install</code>
                            </pre>
                        </div>

                        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
                            <h3 className="text-lg font-semibold mb-3">3. Environment Setup</h3>
                            <pre className="bg-gray-100 dark:bg-gray-900 p-4 rounded-lg overflow-x-auto">
                                <code className="text-sm">cp .env.example .env
php artisan key:generate</code>
                            </pre>
                        </div>

                        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
                            <h3 className="text-lg font-semibold mb-3">4. Database Configuration</h3>
                            <p className="text-gray-600 dark:text-gray-300 mb-3">Update your .env file with database credentials:</p>
                            <pre className="bg-gray-100 dark:bg-gray-900 p-4 rounded-lg overflow-x-auto">
                                <code className="text-sm">DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=guacpanel
DB_USERNAME=your_username
DB_PASSWORD=your_password</code>
                            </pre>
                        </div>

                        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
                            <h3 className="text-lg font-semibold mb-3">5. Run Migrations</h3>
                            <pre className="bg-gray-100 dark:bg-gray-900 p-4 rounded-lg overflow-x-auto">
                                <code className="text-sm">php artisan migrate
php artisan db:seed</code>
                            </pre>
                        </div>

                        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
                            <h3 className="text-lg font-semibold mb-3">6. Build Assets</h3>
                            <pre className="bg-gray-100 dark:bg-gray-900 p-4 rounded-lg overflow-x-auto">
                                <code className="text-sm">npm run build</code>
                            </pre>
                        </div>

                        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
                            <h3 className="text-lg font-semibold mb-3">7. Start Development Server</h3>
                            <pre className="bg-gray-100 dark:bg-gray-900 p-4 rounded-lg overflow-x-auto">
                                <code className="text-sm">php artisan serve</code>
                            </pre>
                        </div>
                    </div>
                </section>

                <section id="common-issues">
                    <h2 className="text-2xl font-bold text-gray-800 dark:text-white mb-4">Common Issues</h2>
                    <div className="space-y-4">
                        <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4">
                            <h3 className="font-semibold text-yellow-800 dark:text-yellow-200 mb-2">Permission Issues</h3>
                            <p className="text-yellow-700 dark:text-yellow-300 text-sm">
                                If you encounter permission issues, make sure storage and bootstrap/cache directories are writable:
                            </p>
                            <pre className="mt-2 bg-yellow-100 dark:bg-yellow-900/30 p-2 rounded text-sm">
                                <code>chmod -R 775 storage bootstrap/cache</code>
                            </pre>
                        </div>
                    </div>
                </section>
            </div>
        </DocumentationLayout>
    );
}
