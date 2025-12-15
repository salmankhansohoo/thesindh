import React, { useEffect } from 'react';
import { useForm, router } from '@inertiajs/react';
import Modal from '@/components/ui/modal';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import InputError from '@/components/ui/InputError';
import PrimaryButton from '@/components/primary-button';
import SecondaryButton from '@/components/secondary-button';
import { MediaFolder } from '@/types';
import Swal from 'sweetalert2';
import { toast } from 'sonner';

interface FolderModalProps {
    show: boolean;
    mode: 'create' | 'edit';
    folder?: MediaFolder | null;
    allFolders: MediaFolder[];
    defaultFolderId?: number | string | null | undefined; // Made prop more permissive
    onClose: () => void;
    onSuccess?: () => void;
}

const FolderModal: React.FC<FolderModalProps> = ({
    show,
    mode,
    folder: folderToEdit,
    allFolders,
    defaultFolderId,
    onClose,
    onSuccess,
}) => {
    const isEditMode = mode === 'edit';

    const { data, setData, post, patch, errors, reset, processing, recentlySuccessful, clearErrors } = useForm({
        name: '',
        parent_id: defaultFolderId ? String(defaultFolderId) : (folderToEdit?.parent_id ? String(folderToEdit.parent_id) : ''),
    });

    useEffect(() => {
        if (show) {
            clearErrors();
            if (isEditMode && folderToEdit) {
                setData({
                    name: folderToEdit.name,
                    parent_id: folderToEdit.parent_id ? String(folderToEdit.parent_id) : '',
                });
            } else {
                setData({
                    name: '',
                    parent_id: defaultFolderId ? String(defaultFolderId) : (allFolders.length > 0 && !defaultFolderId ? String(allFolders[0].id) : ''),
                });
            }
        } else {
            reset();
        }
    }, [show, isEditMode, folderToEdit, defaultFolderId, setData, reset, clearErrors, allFolders]);

    useEffect(() => {
        if (recentlySuccessful && show) {
            reset();
            if (onSuccess) onSuccess();
        }
    }, [recentlySuccessful, reset, onSuccess, show]);

    const handleClose = () => {
        if (processing) return;
        onClose();
    };

    const handleDeleteFolder = () => {
        if (!folderToEdit) return;

        Swal.fire({
            title: 'Are you sure?',
            text: `You are about to delete the folder "${folderToEdit.name}". This action cannot be undone. Media items in this folder will NOT be deleted.`,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#d33',
            cancelButtonColor: '#3085d6',
            confirmButtonText: 'Yes, delete it!',
            background: document.body.classList.contains('dark') ? '#1f2937' : '#fff',
            color: document.body.classList.contains('dark') ? '#e5e7eb' : '#000',
        }).then((result) => {
            if (result.isConfirmed) {
                router.delete(route('admin.media.deleteFolder', folderToEdit.id), {
                    preserveScroll: true,
                    onSuccess: () => {
                        if (onSuccess) onSuccess(); else onClose(); // Parent handles modal close & flash message handles toast
                    },
                    onError: (errorObject: Record<string, string>) => {
                        console.error('Delete folder error:', errorObject);
                        const message = Object.values(errorObject).join(' ') || 'Could not delete folder.';
                        if (message.includes('contains media items') || message.includes('contains sub-folders')) {
                            Swal.fire('Deletion Failed', message, 'error');
                        } else {
                            toast.error(message);
                        }
                    }
                });
            }
        });
    };

    const submit = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (processing) return;

        const payload = {
            name: data.name,
            parent_id: data.parent_id === '' || data.parent_id === null ? null : Number(data.parent_id),
        };

        if (isEditMode && folderToEdit) {
            patch(route('admin.media.updateFolder', { media_folder: folderToEdit.id }), {
                ...payload,
                preserveScroll: true,
                onSuccess: () => {
                    if (onSuccess) onSuccess(); else onClose(); // Parent handles modal close & flash message handles toast
                },
                onError: (errs) => {
                    console.error("Update folder error:", errs);
                }
            });
        } else {
            post(route('admin.media.storeFolder'), {
                ...payload,
                preserveScroll: true,
                onSuccess: () => {
                    if (onSuccess) onSuccess(); else onClose(); // Parent handles modal close & flash message handles toast
                },
                onError: (errs) => {
                    console.error("Create folder error:", errs);
                }
            });
        }
    };

    const modalTitle = isEditMode ? 'Edit Folder' : 'Create New Folder';
    const submitButtonText = isEditMode ? 'Save Changes' : 'Create Folder';

    // This is a simplified version; a full recursive check for children might be needed for deep structures.
    const availableParentFolders = isEditMode && folderToEdit
        ? allFolders.filter(f => f.id !== folderToEdit.id && f.path && folderToEdit.path && !f.path.startsWith(folderToEdit.path + '/'))
        : allFolders;

    return (
        <Modal show={show} onClose={handleClose} maxWidth="lg">
            <form onSubmit={submit} className="p-6 dark:bg-gray-800">
                <h2 className="text-lg font-medium text-gray-900 dark:text-gray-100">
                    {modalTitle}
                </h2>

                <div className="mt-6">
                    <Label htmlFor={`folder-name-${mode}`}>Folder Name</Label>
                    <Input
                        id={`folder-name-${mode}`}
                        name="name"
                        value={data.name}
                        className="mt-1 block w-full dark:bg-gray-700 dark:text-gray-300"
                        autoComplete="off"
                        onChange={(e) => setData('name', e.target.value)}
                        required
                    />
                    <InputError message={errors.name} className="mt-2" />
                </div>

                {!isEditMode && (
                     <div className="mt-4">
                        <Label htmlFor={`parent_id-${mode}`}>Location (Parent Folder)</Label>
                        <select
                            id={`parent_id-${mode}`}
                            name="parent_id"
                            value={data.parent_id} // Ensure this is a string
                            onChange={(e) => setData('parent_id', e.target.value)}
                            className="mt-1 block w-full border-gray-300 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300 focus:border-indigo-500 dark:focus:border-indigo-600 focus:ring-indigo-500 dark:focus:ring-indigo-600 rounded-md shadow-sm"
                        >
                            {availableParentFolders.map((f) => {
                                const pathParts = f.path ? f.path.split('/') : [];
                                const displayPath = pathParts.length > 2 ? `(...${f.path!.substring(0, f.path!.lastIndexOf('/'))})` : '';
                                return (
                                    <option key={f.id} value={String(f.id)}>
                                        {f.name} {displayPath}
                                    </option>
                                );
                            })}
                        </select>
                        <InputError message={errors.parent_id} className="mt-2" />
                    </div>
                )}

                <div className="mt-6 flex justify-end space-x-2">
                    <SecondaryButton type="button" onClick={handleClose} disabled={processing}>
                        Cancel
                    </SecondaryButton>
                    <PrimaryButton type="submit" disabled={processing}>
                        {submitButtonText}
                    </PrimaryButton>
                    {isEditMode && folderToEdit && (
                        <button
                            type="button"
                            onClick={handleDeleteFolder}
                            disabled={processing}
                            className="inline-flex items-center justify-center px-4 py-2 bg-red-600 border border-transparent rounded-md font-semibold text-xs text-white uppercase tracking-widest hover:bg-red-700 active:bg-red-800 focus:outline-none focus:border-red-800 focus:ring focus:ring-red-300 disabled:opacity-25 transition dark:bg-red-500 dark:hover:bg-red-600 dark:active:bg-red-700 dark:focus:ring-red-700"
                        >
                            Delete Forever
                        </button>
                    )}
                </div>
            </form>
        </Modal>
    );
};

export default FolderModal;
