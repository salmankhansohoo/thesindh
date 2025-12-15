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
            'type' => 'required|string', // allow any string
            // item_ids is required if type is not 'custom', must be an array, and have at least one item.
            'item_ids' => [
                Rule::requiredIf(fn () => $type !== 'custom'),
                'nullable',
                'array',
            ],
            'item_ids.*' => [
                'numeric', // Accepts both integer and string numbers
            ],
            // Accept label as string or array for batch add
            'label' => [
                'sometimes',
                'nullable',
                function ($attribute, $value, $fail) {
                    if (!is_null($value) && !is_string($value) && !is_array($value)) {
                        $fail('The ' . $attribute . ' must be a string or array.');
                    }
                },
            ],
            // Accept url as string or array for batch add
            'url' => [
                'sometimes',
                'nullable',
                function ($attribute, $value, $fail) {
                    if (!is_null($value) && !is_string($value) && !is_array($value)) {
                        $fail('The ' . $attribute . ' must be a string or array.');
                    }
                },
            ],
            'target' => 'nullable|string|max:50|in:_self,_blank,_parent,_top',
            'is_external' => 'nullable|boolean',
            'custom_classes' => 'nullable|string|max:255',
            'custom_html_id' => 'nullable|string|max:255',
            'parent_id' => [
                'nullable',
                'integer',
                Rule::exists('navigation_items', 'id')->where(function ($query) use ($menu) {
                    if ($menu) {
                        $query->where('navigation_menu_id', $menu->id);
                    } else {
                        $query->whereRaw('1 = 0');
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
