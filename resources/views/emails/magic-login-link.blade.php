<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>{{ $isNewUser ? 'Welcome! Complete your registration' : 'Your secure login link' }}</title>
    <style>
        body {
            font-family: 'Arial', sans-serif;
            line-height: 1.6;
            margin: 0;
            padding: 0;
            background-color: #f8fafc;
        }
        .container {
            max-width: 600px;
            margin: 0 auto;
            padding: 20px;
        }
        .header {
            text-align: center;
            padding: 40px 20px;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            border-radius: 10px 10px 0 0;
            color: white;
        }
        .content {
            background: white;
            padding: 40px;
            border-radius: 0 0 10px 10px;
            box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
        }
        .button {
            display: inline-block;
            padding: 15px 30px;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            text-decoration: none;
            border-radius: 8px;
            font-weight: bold;
            margin: 20px 0;
            text-align: center;
        }
        .button:hover {
            opacity: 0.9;
        }
        .footer {
            text-align: center;
            padding: 20px;
            color: #6b7280;
            font-size: 14px;
        }
        .warning {
            background-color: #fef3cd;
            border: 1px solid #fde68a;
            border-radius: 6px;
            padding: 15px;
            margin: 20px 0;
            color: #92400e;
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>{{ $isNewUser ? '🎉 Welcome!' : '🔐 Secure Login' }}</h1>
            <p>{{ $isNewUser ? 'Complete your registration' : 'Access your account' }}</p>
        </div>

        <div class="content">
            @if($isNewUser)
                <h2>Welcome to {{ config('app.name') }}!</h2>
                <p>Thank you for signing up! Click the button below to complete your registration and access your account.</p>
            @else
                <h2>Login to {{ config('app.name') }}</h2>
                <p>Click the button below to securely login to your account. No password required!</p>
            @endif

            <div style="text-align: center; margin: 30px 0;">
                <a href="{{ $url }}" class="button">
                    {{ $isNewUser ? 'Complete Registration' : 'Login to Account' }}
                </a>
            </div>

            <div class="warning">
                <strong>⚠️ Security Notice:</strong>
                <ul style="margin: 10px 0; padding-left: 20px;">
                    <li>This link will expire in 10 minutes</li>
                    <li>For security, it can only be used once</li>
                    <li>If you didn't request this, you can safely ignore this email</li>
                </ul>
            </div>

            <p>If the button doesn't work, you can copy and paste this link into your browser:</p>
            <p style="word-break: break-all; padding: 10px; background-color: #f3f4f6; border-radius: 4px; font-family: monospace; font-size: 12px;">
                {{ $url }}
            </p>
        </div>

        <div class="footer">
            <p>This email was sent by {{ config('app.name') }}</p>
            <p>If you have any questions, please contact our support team.</p>
        </div>
    </div>
</body>
</html>
