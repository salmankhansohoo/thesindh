<?php

namespace App\Http\Requests\Appearance;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class AddMenuItemRequest extends FormRequest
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
        $menu = $this->route('menu'); // Get the menu from the route
        $type = $this->input('type');

        $rules = [
            'type' => 'required|string|in:page,post,category,custom',
            // item_ids is required if type is not 'custom', must be an array, and have at least one item.
            'item_ids' => [
                Rule::requiredIf(fn () => $type !== 'custom'),
                'nullable', // Nullable because it's not needed for 'custom'
                'array',
            ],
            // Each item in item_ids must be an integer.
            'item_ids.*' => [
                'integer',
            ],
            'label' => [
                Rule::requiredIf(fn () => $type === 'custom'),
                'nullable',
                'string',
                'max:255'
            ],
            'url' => [
                Rule::requiredIf(fn () => $type === 'custom'),
                'nullable',
                'string',
                'max:2048'
            ],
            'target' => 'nullable|string|max:50|in:_self,_blank,_parent,_top',
            'is_external' => 'nullable|boolean',
            'custom_classes' => 'nullable|string|max:255',
            'custom_html_id' => 'nullable|string|max:255',
            'parent_id' => [
                'nullable',
                'integer',
                Rule::exists('navigation_items', 'id')->where(function ($query) use ($menu) {
                    if ($menu) { // Ensure $menu is not null
                        $query->where('navigation_menu_id', $menu->id);
                    } else {
                        // If $menu is null (e.g. route model binding failed or not applicable),
                        // this parent_id check might need to be reconsidered or always fail.
                        // For now, let's make it fail if menu context is missing.
                        $query->whereRaw('1 = 0'); // Effectively makes the rule fail
                    }
                }),
            ],
        ];

        // If type is not custom, and item_ids is provided, it must not be empty.
        // This handles the case where item_ids is an empty array.
        if ($type !== 'custom') {
            $rules['item_ids'][] = function ($attribute, $value, $fail) {
                if (is_array($value) && empty($value)) {
                    $fail('The ' . $attribute . ' field must contain at least one item when type is not custom.');
                }
            };
        }

        return $rules;
    }
}
