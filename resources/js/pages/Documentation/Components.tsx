import DocumentationLayout from '@/layouts/documentation-layout';

export default function Components() {
    return (
        <DocumentationLayout title="Components - GuacPanel">
            <div className="relative overflow-hidden rounded-2xl mb-12 bg-gradient-to-br from-emerald-600 to-emerald-700 dark:from-emerald-900 dark:to-emerald-800">
                <div className="relative z-10 p-8 md:p-12">
                    <div className="flex items-center mb-6">
                        <div className="w-12 h-12 bg-white/10 rounded-xl flex items-center justify-center mr-4">
                            <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                            </svg>
                        </div>
                        <h1 className="text-3xl md:text-4xl font-bold text-white">UI Components</h1>
                    </div>
                    <p className="text-lg text-emerald-100 dark:text-emerald-200 max-w-3xl">
                        Explore the comprehensive collection of reusable UI components built with React, TypeScript, and shadcn/ui.
                    </p>
                </div>
            </div>

            <div className="space-y-12">
                <section id="form-components">
                    <h2 className="text-2xl font-bold text-gray-800 dark:text-white mb-6">Form Components</h2>
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                        <div className="space-y-6">
                            <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
                                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Input Field</h3>
                                <p className="text-gray-600 dark:text-gray-300 mb-4">
                                    Flexible input component with validation support, error states, and accessibility features.
                                </p>
                                <div className="bg-gray-50 dark:bg-gray-900 rounded-lg p-4 mb-4">
                                    <input 
                                        type="text" 
                                        placeholder="Enter your email"
                                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                                    />
                                </div>
                                <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-4">
                                    <pre className="text-sm text-gray-800 dark:text-gray-200 overflow-x-auto">
{`<Input
  type="email"
  placeholder="Enter your email"
  value={email}
  onChange={setEmail}
  error={errors.email}
  required
/>`}
                                    </pre>
                                </div>
                            </div>

                            <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
                                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Select Dropdown</h3>
                                <p className="text-gray-600 dark:text-gray-300 mb-4">
                                    Searchable select component with multi-select support and custom options.
                                </p>
                                <div className="bg-gray-50 dark:bg-gray-900 rounded-lg p-4 mb-4">
                                    <select className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white">
                                        <option>Choose an option...</option>
                                        <option>Option 1</option>
                                        <option>Option 2</option>
                                        <option>Option 3</option>
                                    </select>
                                </div>
                                <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-4">
                                    <pre className="text-sm text-gray-800 dark:text-gray-200 overflow-x-auto">
{`<Select
  options={roleOptions}
  value={selectedRole}
  onChange={setSelectedRole}
  placeholder="Select a role"
  searchable
/>`}
                                    </pre>
                                </div>
                            </div>
                        </div>

                        <div className="space-y-6">
                            <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
                                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Checkbox & Switch</h3>
                                <p className="text-gray-600 dark:text-gray-300 mb-4">
                                    Toggle components for boolean inputs with custom styling and animation.
                                </p>
                                <div className="bg-gray-50 dark:bg-gray-900 rounded-lg p-4 mb-4 space-y-3">
                                    <label className="flex items-center">
                                        <input type="checkbox" className="rounded border-gray-300 text-blue-600 focus:ring-blue-500" />
                                        <span className="ml-2 text-gray-700 dark:text-gray-300">Enable notifications</span>
                                    </label>
                                    <div className="flex items-center justify-between">
                                        <span className="text-gray-700 dark:text-gray-300">Dark mode</span>
                                        <button className="relative inline-flex h-6 w-11 items-center rounded-full bg-blue-600 transition-colors">
                                            <span className="inline-block h-4 w-4 transform rounded-full bg-white transition-transform translate-x-6"></span>
                                        </button>
                                    </div>
                                </div>
                                <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-4">
                                    <pre className="text-sm text-gray-800 dark:text-gray-200 overflow-x-auto">
{`<Checkbox
  checked={isEnabled}
  onChange={setIsEnabled}
  label="Enable notifications"
/>

<ModernToggle
  checked={darkMode}
  onChange={setDarkMode}
  label="Dark mode"
/>`}
                                    </pre>
                                </div>
                            </div>

                            <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
                                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">File Upload</h3>
                                <p className="text-gray-600 dark:text-gray-300 mb-4">
                                    Drag-and-drop file upload with progress tracking and validation.
                                </p>
                                <div className="bg-gray-50 dark:bg-gray-900 rounded-lg p-4 mb-4">
                                    <div className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-6 text-center">
                                        <svg className="w-12 h-12 text-gray-400 mx-auto mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                                        </svg>
                                        <p className="text-gray-600 dark:text-gray-400">Drop files here or click to browse</p>
                                    </div>
                                </div>
                                <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-4">
                                    <pre className="text-sm text-gray-800 dark:text-gray-200 overflow-x-auto">
{`<FileUpload
  onUpload={handleFileUpload}
  accept="image/*,.pdf"
  maxSize="5MB"
  multiple
/>`}
                                    </pre>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                <section id="layout-components">
                    <h2 className="text-2xl font-bold text-gray-800 dark:text-white mb-6">Layout Components</h2>
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
                            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Modal Dialog</h3>
                            <p className="text-gray-600 dark:text-gray-300 mb-4">
                                Accessible modal component with backdrop, close handlers, and keyboard navigation.
                            </p>
                            <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-4">
                                <pre className="text-sm text-gray-800 dark:text-gray-200 overflow-x-auto">
{`<Modal
  isOpen={isModalOpen}
  onClose={closeModal}
  title="Confirm Action"
>
  <p>Are you sure you want to continue?</p>
  <div className="flex gap-2 mt-4">
    <Button onClick={confirm}>Confirm</Button>
    <Button variant="secondary" onClick={closeModal}>
      Cancel
    </Button>
  </div>
</Modal>`}
                                </pre>
                            </div>
                        </div>

                        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
                            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Data Table</h3>
                            <p className="text-gray-600 dark:text-gray-300 mb-4">
                                Advanced data table with sorting, filtering, pagination, and row selection.
                            </p>
                            <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-4">
                                <pre className="text-sm text-gray-800 dark:text-gray-200 overflow-x-auto">
{`<DataTable
  columns={columns}
  data={users}
  pagination={{
    page: 1,
    pageSize: 10,
    total: 100
  }}
  onPageChange={handlePageChange}
  sortable
  filterable
/>`}
                                </pre>
                            </div>
                        </div>
                    </div>
                </section>

                <section id="feedback-components">
                    <h2 className="text-2xl font-bold text-gray-800 dark:text-white mb-6">Feedback Components</h2>
                    <div className="space-y-6">
                        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
                            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Toast Notifications</h3>
                            <p className="text-gray-600 dark:text-gray-300 mb-4">
                                Non-intrusive notifications for success, error, warning, and info messages.
                            </p>
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
                                <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-3">
                                    <div className="flex items-center">
                                        <svg className="w-5 h-5 text-green-600 dark:text-green-400 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
                                        </svg>
                                        <span className="text-sm font-medium text-green-800 dark:text-green-200">Success</span>
                                    </div>
                                </div>
                                <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-3">
                                    <div className="flex items-center">
                                        <svg className="w-5 h-5 text-red-600 dark:text-red-400 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                                        </svg>
                                        <span className="text-sm font-medium text-red-800 dark:text-red-200">Error</span>
                                    </div>
                                </div>
                                <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-3">
                                    <div className="flex items-center">
                                        <svg className="w-5 h-5 text-yellow-600 dark:text-yellow-400 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                                        </svg>
                                        <span className="text-sm font-medium text-yellow-800 dark:text-yellow-200">Warning</span>
                                    </div>
                                </div>
                                <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-3">
                                    <div className="flex items-center">
                                        <svg className="w-5 h-5 text-blue-600 dark:text-blue-400 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                        </svg>
                                        <span className="text-sm font-medium text-blue-800 dark:text-blue-200">Info</span>
                                    </div>
                                </div>
                            </div>
                            <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-4">
                                <pre className="text-sm text-gray-800 dark:text-gray-200 overflow-x-auto">
{`// Show success toast
toast.success('Operation completed successfully!');

// Show error toast
toast.error('Something went wrong. Please try again.');

// Show toast with custom duration
toast.info('Info message', { duration: 5000 });`}
                                </pre>
                            </div>
                        </div>
                    </div>
                </section>

                <section id="utility-components">
                    <h2 className="text-2xl font-bold text-gray-800 dark:text-white mb-6">Utility Components</h2>
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
                            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Loading States</h3>
                            <p className="text-gray-600 dark:text-gray-300 mb-4">
                                Various loading indicators and skeleton screens for better user experience.
                            </p>
                            <div className="bg-gray-50 dark:bg-gray-900 rounded-lg p-4 mb-4 flex items-center justify-center space-x-4">
                                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                                <div className="flex space-x-1">
                                    <div className="w-2 h-2 bg-blue-600 rounded-full animate-bounce"></div>
                                    <div className="w-2 h-2 bg-blue-600 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                                    <div className="w-2 h-2 bg-blue-600 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                                </div>
                            </div>
                            <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-4">
                                <pre className="text-sm text-gray-800 dark:text-gray-200 overflow-x-auto">
{`<LoadingSpinner size="lg" />
<LoadingDots />
<SkeletonLoader rows={3} />`}
                                </pre>
                            </div>
                        </div>

                        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
                            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Breadcrumbs</h3>
                            <p className="text-gray-600 dark:text-gray-300 mb-4">
                                Navigation breadcrumbs for better user orientation within the application.
                            </p>
                            <div className="bg-gray-50 dark:bg-gray-900 rounded-lg p-4 mb-4">
                                <nav className="flex" aria-label="Breadcrumb">
                                    <ol className="inline-flex items-center space-x-1 md:space-x-3">
                                        <li className="inline-flex items-center">
                                            <a href="#" className="text-blue-600 hover:text-blue-700">Dashboard</a>
                                        </li>
                                        <li>
                                            <div className="flex items-center">
                                                <span className="mx-2 text-gray-400">/</span>
                                                <a href="#" className="text-blue-600 hover:text-blue-700">Users</a>
                                            </div>
                                        </li>
                                        <li aria-current="page">
                                            <div className="flex items-center">
                                                <span className="mx-2 text-gray-400">/</span>
                                                <span className="text-gray-500">Edit User</span>
                                            </div>
                                        </li>
                                    </ol>
                                </nav>
                            </div>
                            <div className="bg-gray-100 dark:bg-gray-900 rounded-lg p-4">
                                <pre className="text-sm text-gray-800 dark:text-gray-200 overflow-x-auto">
{`<Breadcrumbs
  items={[
    { label: 'Dashboard', href: '/dashboard' },
    { label: 'Users', href: '/users' },
    { label: 'Edit User' }
  ]}
/>`}
                                </pre>
                            </div>
                        </div>
                    </div>
                </section>
            </div>
        </DocumentationLayout>
    );
}
