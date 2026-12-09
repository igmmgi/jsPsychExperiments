# check_trials_Exp1.R
# Verification of trial numbers, length matching, concept exhaustion, Free->Forced yoking,
# cell combinations, and manipulation check for LanguageSwitching/Exp1

library(readr)
library(dplyr)
library(tidyr)

dir_data <- file.path(getwd(), "data_sim")
if (!dir.exists(dir_data)) {
  dir_data <- "Experiments8+/LanguageSwitching/Exp1/data_sim"
}

files <- list.files(path = dir_data, pattern = "^sim_.*\\.csv$", full.names = TRUE)
if (length(files) == 0) {
  stop("No simulated data files found in ", dir_data)
}

cat("========================================================================\n")
cat("             LANGUAGE SWITCHING (EXP 1) TRIAL VERIFICATION              \n")
cat("========================================================================\n\n")

for (f in files) {
  cat("------------------------------------------------------------------------\n")
  cat("Analyzing:", basename(f), "\n")
  cat("------------------------------------------------------------------------\n")
  dat <- read_csv(f, show_col_types = FALSE)

  cat(
    "Version:", unique(dat$version),
    "| Task:", unique(dat$task),
    "| Left hand:", unique(dat$left_lang),
    "| Right hand:", unique(dat$right_lang),
    "| Fingers (S/J vs D/K):", unique(dat$left_finger_cat), "/", unique(dat$right_finger_cat), "\n"
  )
  cat(
    "Total rows:", nrow(dat),
    "(Practice:", sum(dat$is_prac == 1),
    ", Experimental:", sum(dat$is_prac == 0 & dat$block_type != "manip_check"),
    ", Manip check:", sum(dat$block_type == "manip_check"), ")\n\n"
  )

  # 1. Block-level summary
  block_summary <- dat %>%
    group_by(block_num, is_prac, block_type) %>%
    summarise(
      n_total = n(),
      n_eng_top = sum(eng_pos == "top", na.rm = TRUE),
      n_ger_top = sum(ger_pos == "top", na.rm = TRUE),
      max_len_diff = ifelse(all(is.na(len_diff)), NA_real_, max(len_diff, na.rm = TRUE)),
      n_unique_concepts = ifelse(
        first(block_type) == "free",
        length(unique(c(eng_id, ger_id))),
        length(unique(target_id))
      ),
      acc_pct = round(100 * mean(corr_code == 1), 1),
      .groups = "drop"
    )
  cat("Trials per Block:\n")
  print(as.data.frame(block_summary))
  cat("\n")

  # 2. Free block constraints check
  free_exp <- dat %>% filter(block_type == "free", is_prac == 0)
  stopifnot(all(free_exp$eng_id != free_exp$ger_id))
  stopifnot(all(free_exp$len_diff <= 2))

  cat("Free Experimental Blocks — Length Difference Distribution:\n")
  print(table(len_diff = free_exp$len_diff))
  cat("\n")

  cat("Free Experimental Blocks — Target Language x Target Category x Position:\n")
  free_cells <- free_exp %>%
    group_by(target_lang, target_cat, target_pos) %>%
    summarise(n = n(), .groups = "drop") %>%
    pivot_wider(names_from = target_pos, values_from = n, values_fill = 0)
  print(as.data.frame(free_cells))
  cat("\n")

  # 3. Exact Free -> Forced yoking verification across all pairs
  free_blocks <- sort(unique(dat$block_num[dat$block_type == "free"]))
  yoking_ok <- TRUE
  for (fb in free_blocks) {
    f_df <- dat %>% filter(block_num == fb) %>% arrange(trial_num)
    y_df <- dat %>% filter(block_num == fb + 1) %>% arrange(trial_num)
    same_word <- all(f_df$target_word == y_df$target_word)
    same_lang <- all(f_df$target_lang == y_df$target_lang)
    same_pos  <- all(f_df$target_pos  == y_df$target_pos)
    same_key  <- all(f_df$correct_key == y_df$correct_key)
    same_trans <- all(f_df$lang_transition == y_df$lang_transition)
    mask_ok   <- all(nchar(y_df$mask_text) == y_df$target_len)
    if (!(same_word && same_lang && same_pos && same_key && same_trans && mask_ok)) {
      yoking_ok <- FALSE
      cat("YOKING MISMATCH in blocks", fb, "->", fb + 1, "\n")
    }
  }
  cat("Free -> Forced Yoking (all 7 pairs: word, lang, pos, key, transition, mask len):",
      ifelse(yoking_ok, "100% EXACT MATCH", "FAILED"), "\n\n")

  # 4. Language transition summary (Experimental blocks)
  cat("Experimental Blocks — Block Type x Target Language x Language Transition:\n")
  trans_summary <- dat %>%
    filter(is_prac == 0, block_type %in% c("free", "forced")) %>%
    group_by(block_type, target_lang, lang_transition) %>%
    summarise(n = n(), .groups = "drop") %>%
    pivot_wider(names_from = lang_transition, values_from = n, values_fill = 0)
  print(as.data.frame(trans_summary))
  cat("\n")

  # 5. Manipulation check summary
  mc <- dat %>% filter(block_type == "manip_check")
  cat(
    "Manipulation Check:", nrow(mc), "words (",
    sum(mc$target_lang == "eng"), "eng,",
    sum(mc$target_lang == "ger"), "ger ) | Score:",
    sum(mc$corr_code == 1), "/", nrow(mc),
    "| Pass (>=7):", ifelse(sum(mc$corr_code == 1) >= 7, "YES", "NO"), "\n\n"
  )
}

