CREATE TYPE "public"."gender_enum" AS ENUM('m', 'f', 'n');--> statement-breakpoint
CREATE TYPE "public"."part_of_speech_enum" AS ENUM('noun', 'verb', 'adjective', 'other');--> statement-breakpoint
CREATE TYPE "public"."translation_code" AS ENUM('ua', 'en');--> statement-breakpoint
CREATE TABLE "nouns" (
	"word_id" integer PRIMARY KEY NOT NULL,
	"gender" "gender_enum" NOT NULL,
	"genitive_form" text,
	"is_n_deklination" boolean,
	"plural_form" text
);
--> statement-breakpoint
CREATE TABLE "sentence_tags" (
	"sentence_id" integer NOT NULL,
	"tag_id" integer NOT NULL,
	CONSTRAINT "sentence_tags_sentence_id_tag_id_unique" UNIQUE("sentence_id","tag_id")
);
--> statement-breakpoint
CREATE TABLE "sentence_tokens" (
	"id" serial PRIMARY KEY NOT NULL,
	"sentence_id" integer NOT NULL,
	"token_text" text NOT NULL,
	"position" integer,
	"word_id" integer
);
--> statement-breakpoint
CREATE TABLE "sentence_translations" (
	"id" serial PRIMARY KEY NOT NULL,
	"sentence_id" integer NOT NULL,
	"language_code" "translation_code" NOT NULL,
	"translation_text" text NOT NULL,
	CONSTRAINT "sentence_translations_sentence_id_language_code_unique" UNIQUE("sentence_id","language_code")
);
--> statement-breakpoint
CREATE TABLE "sentences" (
	"id" serial PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"german_text" text NOT NULL,
	"difficulty_level" text,
	"alternative_answers" jsonb,
	"created_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "tags" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	CONSTRAINT "tags_name_unique" UNIQUE("name")
);
--> statement-breakpoint
CREATE TABLE "verbs" (
	"word_id" integer PRIMARY KEY NOT NULL,
	"auxiliary_verb" text NOT NULL,
	"is_irregular" boolean,
	"perfekt_form" text,
	"praeteritum_3sg" text,
	"presens_3sg" text
);
--> statement-breakpoint
CREATE TABLE "word_tags" (
	"word_id" integer NOT NULL,
	"tag_id" integer NOT NULL,
	CONSTRAINT "word_tags_word_id_tag_id_unique" UNIQUE("word_id","tag_id")
);
--> statement-breakpoint
CREATE TABLE "words" (
	"id" serial PRIMARY KEY NOT NULL,
	"word" text NOT NULL,
	"part_of_speech" "part_of_speech_enum" NOT NULL
);
--> statement-breakpoint
CREATE TABLE "words_translate" (
	"id" serial PRIMARY KEY NOT NULL,
	"word_id" integer NOT NULL,
	"language_code" text NOT NULL,
	"translation_text" text NOT NULL,
	CONSTRAINT "words_translate_word_id_language_code_unique" UNIQUE("word_id","language_code")
);
--> statement-breakpoint
ALTER TABLE "nouns" ADD CONSTRAINT "nouns_word_id_words_id_fk" FOREIGN KEY ("word_id") REFERENCES "public"."words"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sentence_tags" ADD CONSTRAINT "sentence_tags_sentence_id_sentences_id_fk" FOREIGN KEY ("sentence_id") REFERENCES "public"."sentences"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sentence_tags" ADD CONSTRAINT "sentence_tags_tag_id_tags_id_fk" FOREIGN KEY ("tag_id") REFERENCES "public"."tags"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sentence_tokens" ADD CONSTRAINT "sentence_tokens_sentence_id_sentences_id_fk" FOREIGN KEY ("sentence_id") REFERENCES "public"."sentences"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sentence_tokens" ADD CONSTRAINT "sentence_tokens_word_id_words_id_fk" FOREIGN KEY ("word_id") REFERENCES "public"."words"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sentence_translations" ADD CONSTRAINT "sentence_translations_sentence_id_sentences_id_fk" FOREIGN KEY ("sentence_id") REFERENCES "public"."sentences"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "verbs" ADD CONSTRAINT "verbs_word_id_words_id_fk" FOREIGN KEY ("word_id") REFERENCES "public"."words"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "word_tags" ADD CONSTRAINT "word_tags_word_id_words_id_fk" FOREIGN KEY ("word_id") REFERENCES "public"."words"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "word_tags" ADD CONSTRAINT "word_tags_tag_id_tags_id_fk" FOREIGN KEY ("tag_id") REFERENCES "public"."tags"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "words_translate" ADD CONSTRAINT "words_translate_word_id_words_id_fk" FOREIGN KEY ("word_id") REFERENCES "public"."words"("id") ON DELETE no action ON UPDATE no action;