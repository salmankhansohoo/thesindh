import { Link, usePage } from '@inertiajs/react';
import React from 'react';

export default function TemplatesIndex({ templates }: { templates: any[] }) {
    return (
        <div className="p-6">
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-2xl font-bold">Templates</h1>
                <Link href={route('admin.templates.create')} className="btn btn-primary">Create Template</Link>
            </div>
            <table className="min-w-full bg-white border border-gray-200 rounded">
                <thead>
                    <tr>
                        <th className="px-4 py-2 border-b">Name</th>
                        <th className="px-4 py-2 border-b">Type</th>
                        <th className="px-4 py-2 border-b">Menu</th>
                        <th className="px-4 py-2 border-b">Active</th>
                        <th className="px-4 py-2 border-b">Actions</th>
                    </tr>
                </thead>
                <tbody>
                    {templates.map((template) => (
                        <tr key={template.id}>
                            <td className="px-4 py-2 border-b">{template.name}</td>
                            <td className="px-4 py-2 border-b">{template.type}</td>
                            <td className="px-4 py-2 border-b">{template.menu ? template.menu.name : '-'}</td>
                            <td className="px-4 py-2 border-b">{template.is_active ? 'Yes' : 'No'}</td>
                            <td className="px-4 py-2 border-b">
                                <Link href={route('admin.templates.edit', template.id)} className="text-blue-600 hover:underline mr-2">Edit</Link>
                                <Link href={route('admin.templates.show', template.id)} className="text-gray-600 hover:underline mr-2">View</Link>
                                <Link as="button" method="delete" href={route('admin.templates.destroy', template.id)} className="text-red-600 hover:underline">Delete</Link>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
} 