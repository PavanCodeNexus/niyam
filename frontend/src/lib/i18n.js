// All UI copy in English and Kannada. Keep keys symmetric between EN and KN.

export const INTEREST_IDS = ['rules', 'politics', 'sports', 'tech', 'entertainment'];
export const PROFILE_IDS = ['rider', 'student', 'rural'];

export const EN = {
  // Common
  app_name: 'Niyam',
  tagline: 'The rules that affect you, in 60 seconds.',
  next: 'Next',
  back: 'Back',
  close: 'Close',
  cancel: 'Cancel',
  save: 'Save changes',
  save_short: 'Save',
  saving: 'Saving…',
  saved: 'Saved',
  retry: 'Try again',
  loading: 'Loading…',
  home: 'Home',
  settings: 'Settings',
  error_generic: 'Something went wrong. Try again.',
  offline_banner: "You're offline. Showing your last recap.",
  notifications_off_hint: 'Turn on notifications in settings to get your recap.',

  // Onboarding
  onb_language_title: 'Choose your language',
  onb_language_sub: 'You can change this later in settings.',
  onb_interests_title: 'What matters to you?',
  onb_interests_sub: 'Pick the topics you want in your recap.',
  onb_interests_hint: 'Select at least one topic.',
  onb_profile_title: 'Who are you?',
  onb_profile_sub: 'This helps us show rules that affect you.',
  onb_time_title: 'When should we send your recap?',
  onb_time_sub: "We'll notify you at this time every day (IST).",
  onb_time_note: 'Times are in Indian Standard Time (IST).',
  onb_finish: 'Get my recap',
  onb_step: 'Step {current} of {total}',
  onb_saving: 'Setting things up…',
  onb_error: "Couldn't save your choices. Try again.",

  // Interests
  interest_rules: 'Rules',
  interest_politics: 'Politics',
  interest_sports: 'Sports',
  interest_tech: 'Tech',
  interest_entertainment: 'Entertainment',

  // Profiles
  profile_rider: 'Two-wheeler rider',
  profile_student: 'Student',
  profile_rural: 'Rural user',
  profile_rider_desc: 'Traffic rules, licence, helmet',
  profile_student_desc: 'Exams, scholarships, jobs',
  profile_rural_desc: 'Farming, government schemes, panchayat',

  // Stages
  stage_reported: 'Reported',
  stage_announced: 'Announced',
  stage_proposed: 'Proposed',
  stage_passed: 'Passed',
  stage_notified: 'Notified',
  stage_in_force: 'In force',
  stage_changed: 'Changed',
  stage_withdrawn: 'Withdrawn',
  track_reported: 'Reported',
  track_announced: 'Announced',
  track_proposed: 'Proposed',
  track_passed: 'Passed',
  track_notified: 'Notified',
  track_in_force: 'In force',
  track_aria: 'Step {current} of {total}: {stage}',
  region_central: 'Central government',
  region_karnataka: 'Karnataka government',

  // Home
  home_title: "Today's recap",
  home_ready_title: 'Your recap is ready',
  home_play: "Play today's recap",
  home_play_again: 'Play again',
  home_cards_count: '{count} cards · about a minute',
  home_no_news_title: 'No new updates today.',
  home_no_news_sub: 'Your recap will appear here at your reading time.',
  home_reading_time: 'Reading time',
  home_change: 'Change',
  home_past: 'Past recaps',
  home_past_empty: 'No past recaps yet.',
  home_past_cards: '{count} cards',
  home_today: 'Today',
  home_error: "Couldn't load the recap. Try again.",
  home_open_past_aria: 'Open recap from {date}',

  // Story
  story_card_of: 'Card {current} of {total}',
  story_prev: 'Previous card',
  story_next: 'Next card',
  story_finish: 'Finish',
  story_close: 'Close recap',
  story_read_more: 'Read more',
  story_share: 'Share',
  story_affects_yes: 'Affects you: Yes',
  story_affects_no: 'Affects you: No',
  story_affects_maybe: 'Affects you: Maybe',
  story_source: 'Source',
  story_tap_hint: 'Tap right for next · left for back',
  story_hold_hint: 'Hold to pause',
  story_keys_hint: '← → cards · Esc close · Space pause',
  story_paused: 'Paused',
  story_release_hint: 'Release to continue',
  story_copied: 'Link copied',
  story_loading: 'Loading your recap…',
  story_error: "Couldn't load the recap. Try again.",
  story_empty: 'No new updates today.',
  story_share_prefix: 'From Niyam: {headline}',

  // Detail
  detail_title: 'The details',
  detail_what_to_do: 'What to do',
  detail_rule_progress: 'Rule progress',
  detail_effective: 'Effective date',
  detail_sources: 'Sources',
  detail_source_aria: 'Open source in a new tab',
  detail_history: 'Stage history',
  detail_report: 'Report a mistake',
  detail_report_prompt: "What's wrong with this card?",
  detail_report_placeholder: 'Example: wrong date, wrong summary…',
  detail_report_submit: 'Submit report',
  detail_report_sending: 'Sending…',
  detail_report_done: 'Thanks. This card is back under review.',
  detail_report_error: "Couldn't send the report. Try again.",
  detail_reason_required: 'Please write a short reason.',
  detail_disclaimer: 'Simple explanation, not legal advice.',
  detail_error: "Couldn't load this card. Try again.",

  // End
  end_title: "You're updated",
  end_sub: "That's everything for today.",
  end_streak: 'Reading streak',
  end_streak_days: '{count} days',
  end_streak_day: '1 day',
  end_streak_none: 'Start your streak today',
  end_share: 'Share this recap',
  end_copied: 'Link copied',
  end_home: 'Back to home',
  end_again: 'Read recap again',
  end_share_text: "I'm updated on today's rules with Niyam.",
  share_failed_hint: "Couldn't copy automatically. Select the text below and copy it.",
  share_fallback_label: 'Text to share',

  // Settings
  settings_title: 'Settings',
  settings_language: 'Language',
  settings_interests: 'Interests',
  settings_interests_hint: 'Pick what you want in your recap.',
  settings_profile: 'Profile',
  settings_profile_hint: 'Used for "Does it affect me?"',
  settings_time: 'Reading time (IST)',
  settings_time_hint: 'Your recap is ready by this time.',
  settings_notifications: 'Notifications',
  settings_notifications_on: 'Notifications are on',
  settings_notifications_off: 'Turn on notifications',
  settings_notifications_blocked:
    'Notifications are blocked in your browser. Allow them in browser settings.',
  settings_notifications_unsupported: "This browser doesn't support notifications.",
  settings_notifications_not_configured: "Notifications aren't set up on this device yet.",
  settings_notifications_ready_hint: 'Get a nudge here at your reading time.',
  settings_notifications_enable_error: "Couldn't turn on notifications. Try again.",
  settings_save_error: "Couldn't save changes. Try again.",
  settings_delete: 'Delete my data',
  settings_delete_title: 'Delete all your data?',
  settings_delete_body:
    'This removes your profile, interests, recaps and push subscription. It cannot be undone.',
  settings_delete_confirm: 'Delete everything',
  settings_deleting: 'Deleting…',
  settings_delete_error: "Couldn't delete your data. Try again.",
};

export const KN = {
  // Common
  app_name: 'ನಿಯಮ',
  tagline: 'ನಿಮ್ಮ ಮೇಲೆ ಪರಿಣಾಮ ಬೀರುವ ನಿಯಮಗಳು, 60 ಸೆಕೆಂಡುಗಳಲ್ಲಿ.',
  next: 'ಮುಂದೆ',
  back: 'ಹಿಂದೆ',
  close: 'ಮುಚ್ಚಿ',
  cancel: 'ರದ್ದುಮಾಡಿ',
  save: 'ಬದಲಾವಣೆಗಳನ್ನು ಉಳಿಸಿ',
  save_short: 'ಉಳಿಸಿ',
  saving: 'ಉಳಿಸಲಾಗುತ್ತಿದೆ…',
  saved: 'ಉಳಿಸಲಾಗಿದೆ',
  retry: 'ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ',
  loading: 'ಲೋಡ್ ಆಗುತ್ತಿದೆ…',
  home: 'ಮುಖಪುಟ',
  settings: 'ಸೆಟ್ಟಿಂಗ್ಸ್',
  error_generic: 'ಏನೋ ತಪ್ಪಾಗಿದೆ. ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.',
  offline_banner: 'ನೀವು ಆಫ್‌ಲೈನ್‌ನಲ್ಲಿದ್ದೀರಿ. ನಿಮ್ಮ ಕೊನೆಯ ಸಾರಾಂಶವನ್ನು ತೋರಿಸಲಾಗುತ್ತಿದೆ.',
  notifications_off_hint: 'ನಿಮ್ಮ ಸಾರಾಂಶವನ್ನು ಪಡೆಯಲು ಸೆಟ್ಟಿಂಗ್ಸ್‌ನಲ್ಲಿ ಅಧಿಸೂಚನೆಗಳನ್ನು ಆನ್ ಮಾಡಿ.',

  // Onboarding
  onb_language_title: 'ನಿಮ್ಮ ಭಾಷೆಯನ್ನು ಆಯ್ಕೆಮಾಡಿ',
  onb_language_sub: 'ಇದನ್ನು ನಂತರ ಸೆಟ್ಟಿಂಗ್ಸ್‌ನಲ್ಲಿ ಬದಲಾಯಿಸಬಹುದು.',
  onb_interests_title: 'ನಿಮಗೆ ಯಾವುದು ಮುಖ್ಯ?',
  onb_interests_sub: 'ನಿಮ್ಮ ಸಾರಾಂಶದಲ್ಲಿ ಬೇಕಾದ ವಿಷಯಗಳನ್ನು ಆಯ್ಕೆಮಾಡಿ.',
  onb_interests_hint: 'ಕನಿಷ್ಠ ಒಂದು ವಿಷಯವನ್ನು ಆಯ್ಕೆಮಾಡಿ.',
  onb_profile_title: 'ನೀವು ಯಾರು?',
  onb_profile_sub: 'ನಿಮ್ಮ ಮೇಲೆ ಪರಿಣಾಮ ಬೀರುವ ನಿಯಮಗಳನ್ನು ತೋರಿಸಲು ಇದು ಸಹಾಯ ಮಾಡುತ್ತದೆ.',
  onb_time_title: 'ನಿಮ್ಮ ಸಾರಾಂಶವನ್ನು ಯಾವಾಗ ಕಳುಹಿಸಬೇಕು?',
  onb_time_sub: 'ಪ್ರತಿದಿನ ಈ ಸಮಯಕ್ಕೆ ನಾವು ನಿಮಗೆ ತಿಳಿಸುತ್ತೇವೆ (IST).',
  onb_time_note: 'ಸಮಯವನ್ನು ಭಾರತೀಯ ಪ್ರಮಾಣಿತ ಸಮಯದಲ್ಲಿ (IST) ಸೂಚಿಸಲಾಗಿದೆ.',
  onb_finish: 'ನನ್ನ ಸಾರಾಂಶ ಪಡೆಯಿರಿ',
  onb_step: 'ಹಂತ {current} / {total}',
  onb_saving: 'ಸಿದ್ಧಗೊಳಿಸಲಾಗುತ್ತಿದೆ…',
  onb_error: 'ನಿಮ್ಮ ಆಯ್ಕೆಗಳನ್ನು ಉಳಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.',

  // Interests
  interest_rules: 'ನಿಯಮಗಳು',
  interest_politics: 'ರಾಜಕೀಯ',
  interest_sports: 'ಕ್ರೀಡೆ',
  interest_tech: 'ಟೆಕ್',
  interest_entertainment: 'ಮನರಂಜನೆ',

  // Profiles
  profile_rider: 'ಎರಡು ಚಕ್ರ ವಾಹನ ಸವಾರ',
  profile_student: 'ವಿದ್ಯಾರ್ಥಿ',
  profile_rural: 'ಗ್ರಾಮೀಣ ಬಳಕೆದಾರ',
  profile_rider_desc: 'ಸಂಚಾರ ನಿಯಮಗಳು, ಪರವಾನಗಿ, ಹೆಲ್ಮೆಟ್',
  profile_student_desc: 'ಪರೀಕ್ಷೆಗಳು, ವಿದ್ಯಾರ್ಥಿವೇತನ, ಉದ್ಯೋಗ',
  profile_rural_desc: 'ಕೃಷಿ, ಸರ್ಕಾರಿ ಯೋಜನೆಗಳು, ಪಂಚಾಯತ್',

  // Stages
  stage_reported: 'ವರದಿಯಾಗಿದೆ',
  stage_announced: 'ಘೋಷಿಸಲಾಗಿದೆ',
  stage_proposed: 'ಪ್ರಸ್ತಾಪಿಸಲಾಗಿದೆ',
  stage_passed: 'ಅಂಗೀಕರಿಸಲಾಗಿದೆ',
  stage_notified: 'ಅಧಿಸೂಚಿಸಲಾಗಿದೆ',
  stage_in_force: 'ಜಾರಿಯಲ್ಲಿದೆ',
  stage_changed: 'ಬದಲಾಗಿದೆ',
  stage_withdrawn: 'ಹಿಂಪಡೆಯಲಾಗಿದೆ',
  track_reported: 'ವರದಿ',
  track_announced: 'ಘೋಷಣೆ',
  track_proposed: 'ಪ್ರಸ್ತಾವ',
  track_passed: 'ಅಂಗೀಕಾರ',
  track_notified: 'ಅಧಿಸೂಚನೆ',
  track_in_force: 'ಜಾರಿ',
  track_aria: 'ಹಂತ {current} / {total}: {stage}',
  region_central: 'ಕೇಂದ್ರ ಸರ್ಕಾರ',
  region_karnataka: 'ಕರ್ನಾಟಕ ಸರ್ಕಾರ',

  // Home
  home_title: 'ಇಂದಿನ ಸಾರಾಂಶ',
  home_ready_title: 'ನಿಮ್ಮ ಸಾರಾಂಶ ಸಿದ್ಧವಾಗಿದೆ',
  home_play: 'ಇಂದಿನ ಸಾರಾಂಶವನ್ನು ಪ್ಲೇ ಮಾಡಿ',
  home_play_again: 'ಮತ್ತೆ ಪ್ಲೇ ಮಾಡಿ',
  home_cards_count: '{count} ಕಾರ್ಡ್‌ಗಳು · ಸುಮಾರು ಒಂದು ನಿಮಿಷ',
  home_no_news_title: 'ಇಂದು ಹೊಸ ಮಾಹಿತಿ ಇಲ್ಲ.',
  home_no_news_sub: 'ನಿಮ್ಮ ಓದುವ ಸಮಯಕ್ಕೆ ನಿಮ್ಮ ಸಾರಾಂಶ ಇಲ್ಲಿ ಕಾಣಿಸುತ್ತದೆ.',
  home_reading_time: 'ಓದುವ ಸಮಯ',
  home_change: 'ಬದಲಾಯಿಸಿ',
  home_past: 'ಹಿಂದಿನ ಸಾರಾಂಶಗಳು',
  home_past_empty: 'ಇನ್ನೂ ಹಿಂದಿನ ಸಾರಾಂಶಗಳಿಲ್ಲ.',
  home_past_cards: '{count} ಕಾರ್ಡ್‌ಗಳು',
  home_today: 'ಇಂದು',
  home_error: 'ಸಾರಾಂಶವನ್ನು ಲೋಡ್ ಮಾಡಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.',
  home_open_past_aria: '{date} ರ ಸಾರಾಂಶ ತೆರೆಯಿರಿ',

  // Story
  story_card_of: 'ಕಾರ್ಡ್ {current} / {total}',
  story_prev: 'ಹಿಂದಿನ ಕಾರ್ಡ್',
  story_next: 'ಮುಂದಿನ ಕಾರ್ಡ್',
  story_finish: 'ಮುಗಿಸಿ',
  story_close: 'ಸಾರಾಂಶ ಮುಚ್ಚಿ',
  story_read_more: 'ಇನ್ನಷ್ಟು ಓದಿ',
  story_share: 'ಹಂಚಿಕೊಳ್ಳಿ',
  story_affects_yes: 'ನಿಮ್ಮ ಮೇಲೆ ಪರಿಣಾಮ: ಹೌದು',
  story_affects_no: 'ನಿಮ್ಮ ಮೇಲೆ ಪರಿಣಾಮ: ಇಲ್ಲ',
  story_affects_maybe: 'ನಿಮ್ಮ ಮೇಲೆ ಪರಿಣಾಮ: ಇರಬಹುದು',
  story_source: 'ಮೂಲ',
  story_tap_hint: 'ಮುಂದಿನದಕ್ಕೆ ಬಲಕ್ಕೆ · ಹಿಂದಕ್ಕೆ ಎಡಕ್ಕೆ ಟ್ಯಾಪ್ ಮಾಡಿ',
  story_hold_hint: 'ವಿರಾಮಕ್ಕೆ ಹಿಡಿದುಕೊಳ್ಳಿ',
  story_keys_hint: '← → ಕಾರ್ಡ್‌ಗಳು · Esc ಮುಚ್ಚಿ · Space ವಿರಾಮ',
  story_paused: 'ವಿರಾಮ',
  story_release_hint: 'ಮುಂದುವರಿಸಲು ಬಿಡಿ',
  story_copied: 'ಲಿಂಕ್ ಕಾಪಿ ಆಗಿದೆ',
  story_loading: 'ನಿಮ್ಮ ಸಾರಾಂಶ ಲೋಡ್ ಆಗುತ್ತಿದೆ…',
  story_error: 'ಸಾರಾಂಶವನ್ನು ಲೋಡ್ ಮಾಡಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.',
  story_empty: 'ಇಂದು ಹೊಸ ಮಾಹಿತಿ ಇಲ್ಲ.',
  story_share_prefix: 'ನಿಯಮದಿಂದ: {headline}',

  // Detail
  detail_title: 'ವಿವರಗಳು',
  detail_what_to_do: 'ಏನು ಮಾಡಬೇಕು',
  detail_rule_progress: 'ನಿಯಮದ ಪ್ರಗತಿ',
  detail_effective: 'ಜಾರಿ ದಿನಾಂಕ',
  detail_sources: 'ಮೂಲಗಳು',
  detail_source_aria: 'ಮೂಲವನ್ನು ಹೊಸ ಟ್ಯಾಬ್‌ನಲ್ಲಿ ತೆರೆಯಿರಿ',
  detail_history: 'ಹಂತದ ಇತಿಹಾಸ',
  detail_report: 'ತಪ್ಪನ್ನು ವರದಿ ಮಾಡಿ',
  detail_report_prompt: 'ಈ ಕಾರ್ಡ್‌ನಲ್ಲಿ ಏನು ತಪ್ಪಾಗಿದೆ?',
  detail_report_placeholder: 'ಉದಾ: ತಪ್ಪು ದಿನಾಂಕ, ತಪ್ಪು ಸಾರಾಂಶ…',
  detail_report_submit: 'ವರದಿ ಸಲ್ಲಿಸಿ',
  detail_report_sending: 'ಕಳುಹಿಸಲಾಗುತ್ತಿದೆ…',
  detail_report_done: 'ಧನ್ಯವಾದಗಳು. ಈ ಕಾರ್ಡ್ ಮರುಪರಿಶೀಲನೆಗೆ ಹಿಂತಿರುಗಿದೆ.',
  detail_report_error: 'ವರದಿ ಕಳುಹಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.',
  detail_reason_required: 'ದಯವಿಟ್ಟು ಒಂದು ಸಣ್ಣ ಕಾರಣ ಬರೆಯಿರಿ.',
  detail_disclaimer: 'ಸರಳ ವಿವರಣೆ, ಇದು ಕಾನೂನು ಸಲಹೆಯಲ್ಲ.',
  detail_error: 'ಈ ಕಾರ್ಡ್ ಲೋಡ್ ಮಾಡಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.',

  // End
  end_title: 'ನೀವು ಅಪ್‌ಡೇಟ್ ಆಗಿದ್ದೀರಿ',
  end_sub: 'ಇಂದಿಗೆ ಅಷ್ಟೇ.',
  end_streak: 'ಓದುವ ಸರಣಿ',
  end_streak_days: '{count} ದಿನಗಳು',
  end_streak_day: '1 ದಿನ',
  end_streak_none: 'ಇಂದೇ ನಿಮ್ಮ ಸರಣಿ ಪ್ರಾರಂಭಿಸಿ',
  end_share: 'ಈ ಸಾರಾಂಶ ಹಂಚಿಕೊಳ್ಳಿ',
  end_copied: 'ಲಿಂಕ್ ಕಾಪಿ ಆಗಿದೆ',
  end_home: 'ಮುಖಪುಟಕ್ಕೆ ಹಿಂತಿರುಗಿ',
  end_again: 'ಸಾರಾಂಶ ಮತ್ತೆ ಓದಿ',
  end_share_text: 'ನಿಯಮದೊಂದಿಗೆ ಇಂದಿನ ನಿಯಮಗಳ ಬಗ್ಗೆ ನಾನು ಅಪ್‌ಡೇಟ್ ಆಗಿದ್ದೇನೆ.',
  share_failed_hint: 'ಸ್ವಯಂಚಾಲಿತವಾಗಿ ಕಾಪಿ ಮಾಡಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ಕೆಳಗಿನ ಪಠ್ಯವನ್ನು ಆಯ್ಕೆ ಮಾಡಿ ಕಾಪಿ ಮಾಡಿ.',
  share_fallback_label: 'ಹಂಚಿಕೊಳ್ಳಬೇಕಾದ ಪಠ್ಯ',

  // Settings
  settings_title: 'ಸೆಟ್ಟಿಂಗ್ಸ್',
  settings_language: 'ಭಾಷೆ',
  settings_interests: 'ಆಸಕ್ತಿಗಳು',
  settings_interests_hint: 'ನಿಮ್ಮ ಸಾರಾಂಶದಲ್ಲಿ ಬೇಕಾದ ವಿಷಯಗಳನ್ನು ಆಯ್ಕೆಮಾಡಿ.',
  settings_profile: 'ಪ್ರೊಫೈಲ್',
  settings_profile_hint: '"ನನ್ನ ಮೇಲೆ ಪರಿಣಾಮ?" ಗಾಗಿ ಬಳಸಲಾಗುತ್ತದೆ.',
  settings_time: 'ಓದುವ ಸಮಯ (IST)',
  settings_time_hint: 'ಈ ಸಮಯಕ್ಕೆ ನಿಮ್ಮ ಸಾರಾಂಶ ಸಿದ್ಧವಾಗಿರುತ್ತದೆ.',
  settings_notifications: 'ಅಧಿಸೂಚನೆಗಳು',
  settings_notifications_on: 'ಅಧಿಸೂಚನೆಗಳು ಆನ್ ಆಗಿವೆ',
  settings_notifications_off: 'ಅಧಿಸೂಚನೆಗಳನ್ನು ಆನ್ ಮಾಡಿ',
  settings_notifications_blocked:
    'ನಿಮ್ಮ ಬ್ರೌಸರ್‌ನಲ್ಲಿ ಅಧಿಸೂಚನೆಗಳನ್ನು ನಿರ್ಬಂಧಿಸಲಾಗಿದೆ. ಬ್ರೌಸರ್ ಸೆಟ್ಟಿಂಗ್ಸ್‌ನಲ್ಲಿ ಅನುಮತಿಸಿ.',
  settings_notifications_unsupported: 'ಈ ಬ್ರೌಸರ್ ಅಧಿಸೂಚನೆಗಳನ್ನು ಬೆಂಬಲಿಸುವುದಿಲ್ಲ.',
  settings_notifications_not_configured: 'ಈ ಸಾಧನದಲ್ಲಿ ಅಧಿಸೂಚನೆಗಳು ಇನ್ನೂ ಸಿದ್ಧವಾಗಿಲ್ಲ.',
  settings_notifications_ready_hint: 'ನಿಮ್ಮ ಓದುವ ಸಮಯಕ್ಕೆ ಇಲ್ಲಿ ಒಂದು ಜ್ಞಾಪನೆ ಪಡೆಯಿರಿ.',
  settings_notifications_enable_error: 'ಅಧಿಸೂಚನೆಗಳನ್ನು ಆನ್ ಮಾಡಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.',
  settings_save_error: 'ಬದಲಾವಣೆಗಳನ್ನು ಉಳಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.',
  settings_delete: 'ನನ್ನ ಡೇಟಾವನ್ನು ಅಳಿಸಿ',
  settings_delete_title: 'ನಿಮ್ಮ ಎಲ್ಲಾ ಡೇಟಾವನ್ನು ಅಳಿಸಬೇಕೇ?',
  settings_delete_body:
    'ಇದು ನಿಮ್ಮ ಪ್ರೊಫೈಲ್, ಆಸಕ್ತಿಗಳು, ಸಾರಾಂಶಗಳು ಮತ್ತು ಪುಶ್ ಚಂದಾದಾರಿಕೆಯನ್ನು ತೆಗೆದುಹಾಕುತ್ತದೆ. ಇದನ್ನು ರದ್ದುಮಾಡಲು ಸಾಧ್ಯವಿಲ್ಲ.',
  settings_delete_confirm: 'ಎಲ್ಲವನ್ನೂ ಅಳಿಸಿ',
  settings_deleting: 'ಅಳಿಸಲಾಗುತ್ತಿದೆ…',
  settings_delete_error: 'ನಿಮ್ಮ ಡೇಟಾವನ್ನು ಅಳಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.',
};

const DICTS = { en: EN, kn: KN };

export function getT(language) {
  const dict = DICTS[language] || EN;
  return (key, vars) => {
    let text = dict[key] ?? EN[key] ?? key;
    if (vars) {
      for (const [name, value] of Object.entries(vars)) {
        text = text.replaceAll(`{${name}}`, String(value));
      }
    }
    return text;
  };
}

export function stageLabel(stage, language) {
  return getT(language)(`stage_${stage}`);
}

export function initialsForProfile(profile, t) {
  return t(`profile_${profile || 'rural'}`);
}
