import { Head } from '@inertiajs/react';
import DocumentationLayout from '@/layouts/documentation-layout';

export default function Index() {
    return (
        <DocumentationLayout title="Documentation - GuacPanel">
            <div className="relative overflow-hidden rounded-2xl mb-12 bg-gradient-to-br from-teal-600 to-teal-700 dark:from-teal-900 dark:to-teal-800">
                <div className="relative z-10 p-8 md:p-12">
                    <div className="flex items-center mb-6">
                        <div className="w-12 h-12 bg-white/10 rounded-xl flex items-center justify-center mr-4">
                            <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                            </svg>
                        </div>
                        <h1 className="text-3xl md:text-4xl font-bold text-white">Introduction</h1>
                    </div>
                    <p className="text-lg text-teal-100 dark:text-teal-200 max-w-3xl mb-8">
                        Transform your Laravel development workflow with GuacPanel - a VILT stack starter kit that
                        accelerates app development with pre-configured authentication, UI components, and developer tools.
                    </p>
                    <div className="flex flex-wrap gap-4">
                        <a href="#quick-start" className="inline-flex items-center px-6 py-3 rounded-lg bg-white text-teal-500 hover:bg-teal-50 transition-colors font-medium">
                            <svg className="w-5 h-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                            </svg>
                            Start building now
                        </a>
                        <a href="https://github.com/otatechie/guacpanel-tailwind" target="_blank" className="inline-flex items-center px-6 py-3 rounded-lg bg-teal-500 text-white hover:bg-teal-400 transition-colors font-medium">
                            <svg className="w-5 h-5 mr-2" fill="currentColor" viewBox="0 0 24 24">
                                <path fillRule="evenodd" d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" clipRule="evenodd" />
                            </svg>
                            Explore source code
                        </a>
                    </div>
                </div>
            </div>

            <div className="border-t border-gray-200 py-2"></div>

            <div className="space-y-12">
                <section id="authentication" className="scroll-mt-16">
                    <div className="flex items-center mb-6">
                        <div className="w-10 h-10 bg-teal-100 dark:bg-teal-900/30 rounded-lg flex items-center justify-center mr-4">
                            <svg className="w-5 h-5 text-teal-500 dark:text-teal-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                            </svg>
                        </div>
                        <h2 className="text-2xl font-bold text-gray-800 dark:text-white">Authentication</h2>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="group relative bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4 hover:border-teal-500 dark:hover:border-teal-500 transition-all duration-300">
                            <h3 className="font-semibold text-gray-900 dark:text-white mb-2">Secure Login</h3>
                            <p className="text-gray-600 dark:text-gray-300 text-sm">Based on Laravel's authentication system with role-based permissions and security policies.</p>
                        </div>
                        <div className="group relative bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4 hover:border-teal-500 dark:hover:border-teal-500 transition-all duration-300">
                            <h3 className="font-semibold text-gray-900 dark:text-white mb-2">Passwordless Login</h3>
                            <p className="text-gray-600 dark:text-gray-300 text-sm">Streamlined authentication without passwords using magic links for improved user experience.</p>
                        </div>
                    </div>
                </section>

                <section id="interface" className="scroll-mt-16">
                    <div className="flex items-center mb-6">
                        <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900/30 rounded-lg flex items-center justify-center mr-4">
                            <svg className="w-5 h-5 text-blue-500 dark:text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                            </svg>
                        </div>
                        <h2 className="text-2xl font-bold text-gray-800 dark:text-white">Interface & Layout</h2>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4">
                            <h3 className="font-semibold text-gray-900 dark:text-white mb-2">Responsive Layout</h3>
                            <p className="text-gray-600 dark:text-gray-300 text-sm">Mobile-friendly interface built with Tailwind CSS.</p>
                        </div>
                        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4">
                            <h3 className="font-semibold text-gray-900 dark:text-white mb-2">Dark/Light Mode</h3>
                            <p className="text-gray-600 dark:text-gray-300 text-sm">Toggle between themes for optimal viewing.</p>
                        </div>
                        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4">
                            <h3 className="font-semibold text-gray-900 dark:text-white mb-2">Dashboard Overview</h3>
                            <p className="text-gray-600 dark:text-gray-300 text-sm">Customizable home page with key metrics.</p>
                        </div>
                    </div>
                </section>
            </div>
        </DocumentationLayout>
    );
}
