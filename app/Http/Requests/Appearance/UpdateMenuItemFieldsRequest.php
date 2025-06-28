<?php

namespace App\Http\Requests\Appearance;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use App\Models\NavigationItem;

class UpdateMenuItemFieldsRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, \Illuminate\Contracts\Validation\ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        $item = $this->route('item'); // Get the NavigationItem from the route

        return [
            'label' => 'sometimes|required|string|max:255',
            'url' => 'sometimes|nullable|string|max:2048',
            'slug' => 'sometimes|nullable|string|max:255',
            'order' => 'sometimes|integer|min:1',
            'target' => 'sometimes|nullable|string|max:50',
            'is_external' => 'sometimes|boolean',
            'item_id' => 'sometimes|nullable|max:255', // Can be numeric ID or string like #field_id
            'item_type' => 'sometimes|nullable|string|max:50',
            'custom_classes' => 'sometimes|nullable|string|max:255',
            'custom_html_id' => 'sometimes|nullable|string|max:255',
            'parent_id' => [
                'sometimes', // Validate the following rules only if parent_id is present in the request
                'nullable',  // Allows null or empty string (which ConvertEmptyStringsToNull middleware makes null)
                'integer',   // Must be an integer if not null
                Rule::exists('navigation_items', 'id')->where(function ($query) use ($item) {
                    // Ensure parent_id exists in the same menu as the item being updated
                    if ($item) { // Check if $item is loaded
                        $query->where('navigation_menu_id', $item->navigation_menu_id);
                    }
                }),
                Rule::notIn($item ? [$item->id] : []), // Item cannot be its own parent; ensure $item exists
            ],
        ];
    }
}
