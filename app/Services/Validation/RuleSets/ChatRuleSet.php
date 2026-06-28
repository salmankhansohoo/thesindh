<?php

namespace App\Services\Validation\RuleSets;

class ChatRuleSet
{
    public static function sendMessage(): array
    {
        return [
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255'],
            'message' => ['required', 'string', 'min:1', 'max:5000'],
        ];
    }

    public static function startChat(): array
    {
        return [
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255'],
        ];
    }

    public static function lookupByEmail(): array
    {
        return [
            'email' => ['required', 'email'],
        ];
    }

    public static function typing(): array
    {
        return [
            'conversation_id' => ['required', 'integer', 'exists:chat_conversations,id'],
            'sender_type' => ['required', 'in:user,admin'],
            'is_typing' => ['required', 'boolean'],
        ];
    }

    public static function review(): array
    {
        return [
            'rating' => ['required', 'integer', 'min:1', 'max:5'],
            'review' => ['nullable', 'string', 'max:1000'],
        ];
    }

    public static function attributes(): array
    {
        return [
            'name' => __('validation.attributes.name'),
            'email' => __('validation.attributes.email'),
            'message' => __('validation.attributes.message'),
        ];
    }
}
