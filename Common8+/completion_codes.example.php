<?php
declare(strict_types=1);

// Prevent direct HTTP access to this config file
if (realpath(__FILE__) === realpath($_SERVER['SCRIPT_FILENAME'] ?? '')) {
    http_response_code(403);
    exit('Forbidden');
}

// Copy this file to Common8+/completion_codes.php on the server (gitignored).
// Generate a strong random secret with: openssl rand -hex 32
return [
    'secret' => 'REPLACE_WITH_64_HEX_CHAR_RANDOM_SECRET',
    'max_token_age_sec' => 14400, // 4 hours max session length
    'experiments' => [
        'Experiments8+/IronicNegation/Flanker' => [
            'full' => [
                'code' => 'REPLACE_WITH_PROLIFIC_CODE',
                'url' => 'https://app.prolific.com/submissions/complete?cc=REPLACE_WITH_PROLIFIC_CODE',
                'min_rows' => 496,
                'min_duration_sec' => 300,
            ],
        ],
        'Experiments8+/IronicNegation/Simon' => [
            'full' => [
                'code' => 'REPLACE_WITH_PROLIFIC_CODE',
                'url' => 'https://app.prolific.com/submissions/complete?cc=REPLACE_WITH_PROLIFIC_CODE',
                'min_rows' => 496,
                'min_duration_sec' => 300,
            ],
        ],
        'Experiments8+/IronicNegation/Stroop' => [
            'full' => [
                'code' => 'REPLACE_WITH_PROLIFIC_CODE',
                'url' => 'https://app.prolific.com/submissions/complete?cc=REPLACE_WITH_PROLIFIC_CODE',
                'min_rows' => 496,
                'min_duration_sec' => 300,
            ],
        ],
        'Experiments8+/GestureConflict/ListWideInduceDiagnostic/Exp4.1' => [
            'full' => [
                'code' => 'REPLACE_WITH_FULL_PROLIFIC_CODE',
                'url' => 'https://app.prolific.com/submissions/complete?cc=REPLACE_WITH_FULL_PROLIFIC_CODE',
                'min_rows' => 560,
                'min_duration_sec' => 600,
            ],
            'early_exit' => [
                'code' => 'REPLACE_WITH_EARLY_EXIT_CODE',
                'url' => 'https://app.prolific.com/submissions/complete?cc=REPLACE_WITH_EARLY_EXIT_CODE',
                'min_rows' => 32,
                'min_duration_sec' => 30,
            ],
        ],
        'Experiments8+/GestureConflict/ListWideInduceDiagnostic/Exp4.2' => [
            'full' => [
                'code' => 'REPLACE_WITH_FULL_PROLIFIC_CODE',
                'url' => 'https://app.prolific.com/submissions/complete?cc=REPLACE_WITH_FULL_PROLIFIC_CODE',
                'min_rows' => 560,
                'min_duration_sec' => 600,
            ],
            'early_exit' => [
                'code' => 'REPLACE_WITH_EARLY_EXIT_CODE',
                'url' => 'https://app.prolific.com/submissions/complete?cc=REPLACE_WITH_EARLY_EXIT_CODE',
                'min_rows' => 32,
                'min_duration_sec' => 30,
            ],
        ],
        'Experiments8+/LanguageSwitching/Exp1' => [
            'full' => [
                'code' => '',
                'url' => '',
                'min_rows' => 1002,
                'min_duration_sec' => 600,
            ],
        ],
    ],
];

