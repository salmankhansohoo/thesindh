<?php

namespace App\Services\Validation\RuleSets;

use Illuminate\Support\Facades\Auth;

class CommentRuleSet
{
    public static function index(): array
    {
        return [
            'content_type_id' => ['required', 'integer', 'exists:content_types,id'],
            'entry_id' => ['required', 'integer', 'min:1'],
            'page' => ['sometimes', 'integer', 'min:1'],
            'per_page' => ['sometimes', 'integer', 'min:1', 'max:50'],
        ];
    }

    public static function store(): array
    {
        $guest = ! Auth::check();

        return [
            'content_type_id' => ['required', 'integer', 'exists:content_types,id'],
            'entry_id' => ['required', 'integer', 'min:1'],
            'parent_id' => ['nullable', 'integer', 'exists:comments,id'],
            'author_name' => [$guest ? 'required' : 'nullable', 'string', 'max:100'],
            'author_email' => [$guest ? 'required' : 'nullable', 'email', 'max:200'],
            'author_website' => ['nullable', 'url', 'max:300'],
            'body' => ['required', 'string', 'min:2', 'max:2000'],
        ];
    }

    public static function attributes(): array
    {
        return [
            'content_type_id' => __('validation.attributes.content_type_id'),
            'entry_id' => __('validation.attributes.entry_id'),
            'parent_id' => __('validation.attributes.parent_id'),
            'author_name' => __('validation.attributes.author_name'),
            'author_email' => __('validation.attributes.author_email'),
            'author_website' => __('validation.attributes.author_website'),
            'body' => __('validation.attributes.body'),
        ];
    }
}
