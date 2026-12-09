CREATE SEQUENCE "public"."sentence_tokens_id_seq" AS integer INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1 NO CYCLE;

CREATE SEQUENCE "public"."sentence_translations_id_seq" AS integer INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1 NO CYCLE;

CREATE SEQUENCE "public"."sentences_id_seq" AS integer INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1 NO CYCLE;

CREATE SEQUENCE "public"."tags_id_seq" AS integer INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1 NO CYCLE;

CREATE SEQUENCE "public"."words_id_seq" AS integer INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1 NO CYCLE;

CREATE SEQUENCE "public"."words_translate_id_seq" AS integer INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1 NO CYCLE;

CREATE TABLE "public"."nouns" (
  "word_id" integer NOT NULL,
  CONSTRAINT "nouns_pkey" PRIMARY KEY (word_id)
);

CREATE TABLE "public"."sentence_tags" (
  "sentence_id" integer NOT NULL,
  "tag_id"      integer NOT NULL,
  CONSTRAINT "sentence_tags_pkey" PRIMARY KEY (sentence_id, tag_id)
);

CREATE TABLE "public"."sentence_tokens" (
  "id"          integer                NOT NULL DEFAULT nextval('public.sentence_tokens_id_seq'::regclass),
  "sentence_id" integer                NOT NULL,
  "token_text"  character varying(100) NOT NULL,
  "position"    integer,
  "word_id"     integer,
  CONSTRAINT "sentence_tokens_pkey" PRIMARY KEY (id),
  CONSTRAINT "unique_token_position" UNIQUE (sentence_id, "position")
);

CREATE TABLE "public"."sentence_translations" (
  "id"          integer NOT NULL DEFAULT nextval('public.sentence_translations_id_seq'::regclass),
  "sentence_id" integer NOT NULL,
  CONSTRAINT "sentence_translations_pkey" PRIMARY KEY (id)
);

CREATE TABLE "public"."sentences" (
  "id"                  integer                     NOT NULL DEFAULT nextval('public.sentences_id_seq'::regclass),
  "german_text"         text                        NOT NULL,
  "alternative_answers" jsonb                       DEFAULT '[]'::jsonb,
  "slug"                character varying(100)      NOT NULL,
  "difficulty_level"    character varying(10),
  "created_at"          timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "sentences_pkey" PRIMARY KEY (id),
  CONSTRAINT "sentences_slug_key" UNIQUE (slug)
);

CREATE TABLE "public"."tags" (
  "id"   integer                NOT NULL DEFAULT nextval('public.tags_id_seq'::regclass),
  "name" character varying(100) NOT NULL,
  CONSTRAINT "tags_name_key" UNIQUE (name),
  CONSTRAINT "tags_pkey" PRIMARY KEY (id)
);

CREATE TABLE "public"."verbs" (
  "word_id"         integer                NOT NULL,
  "is_irregular"    boolean                DEFAULT false,
  "presens_3sg"     character varying(255),
  "praeteritum_3sg" character varying(255),
  "perfekt_form"    character varying(255),
  "auxiliary_verb"  character varying(10)  NOT NULL,
  CONSTRAINT "verbs_pkey" PRIMARY KEY (word_id)
);

CREATE TABLE "public"."word_tags" (
  "word_id" integer NOT NULL,
  "tag_id"  integer NOT NULL,
  CONSTRAINT "word_tags_pkey" PRIMARY KEY (word_id, tag_id)
);

CREATE TABLE "public"."words_translate" (
  "id"               integer                NOT NULL DEFAULT nextval('public.words_translate_id_seq'::regclass),
  "word_id"          integer                NOT NULL,
  "language_code"    character varying(5)   NOT NULL,
  "translation_text" character varying(255) NOT NULL,
  CONSTRAINT "unique_word_lang_translation" UNIQUE (word_id, language_code, translation_text),
  CONSTRAINT "words_translate_pkey" PRIMARY KEY (id)
);

CREATE TABLE "public"."words" (
  "id"   integer                NOT NULL DEFAULT nextval('public.words_id_seq'::regclass),
  "word" character varying(255) NOT NULL,
  CONSTRAINT "words_pkey" PRIMARY KEY (id)
);

ALTER SEQUENCE "public"."sentence_tokens_id_seq" OWNED BY "public"."sentence_tokens"."id";

ALTER SEQUENCE "public"."sentence_translations_id_seq" OWNED BY "public"."sentence_translations"."id";

ALTER SEQUENCE "public"."sentences_id_seq" OWNED BY "public"."sentences"."id";

ALTER SEQUENCE "public"."tags_id_seq" OWNED BY "public"."tags"."id";

ALTER SEQUENCE "public"."words_id_seq" OWNED BY "public"."words"."id";

ALTER SEQUENCE "public"."words_translate_id_seq" OWNED BY "public"."words_translate"."id";

CREATE TYPE "public"."gender_enum" AS ENUM (
  'm',
  'f',
  'n'
);

ALTER TABLE "public"."nouns"
  ADD COLUMN "gender" public.gender_enum NOT NULL;

ALTER TABLE "public"."nouns"
  ADD COLUMN "plural_form" character varying(255);

ALTER TABLE "public"."nouns"
  ADD COLUMN "genitive_form" character varying(255);

ALTER TABLE "public"."nouns"
  ADD COLUMN "is_n_deklination" boolean DEFAULT false;

CREATE TYPE "public"."part_of_speech_enum" AS ENUM (
  'noun',
  'verb',
  'adjective',
  'other'
);

ALTER TABLE "public"."words"
  ADD COLUMN "part_of_speech" public.part_of_speech_enum NOT NULL;

CREATE TYPE "public"."translation_code" AS ENUM (
  'ua',
  'en'
);

ALTER TABLE "public"."sentence_translations"
  ADD COLUMN "language_code" public.translation_code NOT NULL;

ALTER TABLE "public"."sentence_translations"
  ADD COLUMN "translation_text" text NOT NULL;

ALTER TABLE "public"."sentence_translations"
  ADD CONSTRAINT "unique_sentence_lang" UNIQUE (sentence_id, language_code, translation_text);

ALTER TABLE "public"."sentence_tags"
  ADD CONSTRAINT "sentence_tags_sentence_id_fkey" FOREIGN KEY (sentence_id) REFERENCES public.sentences(id) ON DELETE CASCADE;

ALTER TABLE "public"."sentence_tokens"
  ADD CONSTRAINT "sentence_tokens_sentence_id_fkey" FOREIGN KEY (sentence_id) REFERENCES public.sentences(id) ON DELETE CASCADE;

ALTER TABLE "public"."sentence_translations"
  ADD CONSTRAINT "sentence_translations_sentence_id_fkey" FOREIGN KEY (sentence_id) REFERENCES public.sentences(id) ON DELETE CASCADE;

ALTER TABLE "public"."sentence_tags"
  ADD CONSTRAINT "sentence_tags_tag_id_fkey" FOREIGN KEY (tag_id) REFERENCES public.tags(id) ON DELETE CASCADE;

ALTER TABLE "public"."word_tags"
  ADD CONSTRAINT "word_tags_tag_id_fkey" FOREIGN KEY (tag_id) REFERENCES public.tags(id) ON DELETE CASCADE;

ALTER TABLE "public"."nouns"
  ADD CONSTRAINT "nouns_word_id_fkey" FOREIGN KEY (word_id) REFERENCES public.words(id) ON DELETE CASCADE;

ALTER TABLE "public"."sentence_tokens"
  ADD CONSTRAINT "sentence_tokens_word_id_fkey" FOREIGN KEY (word_id) REFERENCES public.words(id) ON DELETE SET NULL;

ALTER TABLE "public"."verbs"
  ADD CONSTRAINT "verbs_word_id_fkey" FOREIGN KEY (word_id) REFERENCES public.words(id) ON DELETE CASCADE;

ALTER TABLE "public"."word_tags"
  ADD CONSTRAINT "word_tags_word_id_fkey" FOREIGN KEY (word_id) REFERENCES public.words(id) ON DELETE CASCADE;

ALTER TABLE "public"."words_translate"
  ADD CONSTRAINT "words_translate_word_id_fkey" FOREIGN KEY (word_id) REFERENCES public.words(id) ON DELETE CASCADE;

CREATE INDEX idx_sentence_tokens_sentence_id ON public.sentence_tokens USING btree (sentence_id);

CREATE INDEX idx_words_translate_word_id ON public.words_translate USING btree (word_id);

GRANT SELECT, UPDATE, USAGE ON SEQUENCE "public"."sentence_tokens_id_seq" TO "anon", "authenticated";

REVOKE ALL ON SEQUENCE "public"."sentence_tokens_id_seq" FROM "postgres";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE "public"."sentence_tokens_id_seq" TO "postgres";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE "public"."sentence_tokens_id_seq" TO "service_role";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE "public"."sentence_translations_id_seq" TO "anon", "authenticated";

REVOKE ALL ON SEQUENCE "public"."sentence_translations_id_seq" FROM "postgres";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE "public"."sentence_translations_id_seq" TO "postgres";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE "public"."sentence_translations_id_seq" TO "service_role";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE "public"."sentences_id_seq" TO "anon", "authenticated";

REVOKE ALL ON SEQUENCE "public"."sentences_id_seq" FROM "postgres";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE "public"."sentences_id_seq" TO "postgres";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE "public"."sentences_id_seq" TO "service_role";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE "public"."tags_id_seq" TO "anon", "authenticated";

REVOKE ALL ON SEQUENCE "public"."tags_id_seq" FROM "postgres";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE "public"."tags_id_seq" TO "postgres";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE "public"."tags_id_seq" TO "service_role";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE "public"."words_id_seq" TO "anon", "authenticated";

REVOKE ALL ON SEQUENCE "public"."words_id_seq" FROM "postgres";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE "public"."words_id_seq" TO "postgres";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE "public"."words_id_seq" TO "service_role";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE "public"."words_translate_id_seq" TO "anon", "authenticated";

REVOKE ALL ON SEQUENCE "public"."words_translate_id_seq" FROM "postgres";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE "public"."words_translate_id_seq" TO "postgres";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE "public"."words_translate_id_seq" TO "service_role";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."nouns" TO "anon", "authenticated";

REVOKE ALL ON TABLE "public"."nouns" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."nouns" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."nouns" TO "service_role";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."sentence_tags" TO "anon", "authenticated";

REVOKE ALL ON TABLE "public"."sentence_tags" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."sentence_tags" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."sentence_tags" TO "service_role";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."sentence_tokens" TO "anon", "authenticated";

REVOKE ALL ON TABLE "public"."sentence_tokens" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."sentence_tokens" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."sentence_tokens" TO "service_role";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."sentence_translations" TO "anon", "authenticated";

REVOKE ALL ON TABLE "public"."sentence_translations" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."sentence_translations" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."sentence_translations" TO "service_role";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."sentences" TO "anon", "authenticated";

REVOKE ALL ON TABLE "public"."sentences" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."sentences" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."sentences" TO "service_role";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."tags" TO "anon", "authenticated";

REVOKE ALL ON TABLE "public"."tags" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."tags" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."tags" TO "service_role";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."verbs" TO "anon", "authenticated";

REVOKE ALL ON TABLE "public"."verbs" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."verbs" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."verbs" TO "service_role";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."word_tags" TO "anon", "authenticated";

REVOKE ALL ON TABLE "public"."word_tags" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."word_tags" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."word_tags" TO "service_role";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."words" TO "anon", "authenticated";

REVOKE ALL ON TABLE "public"."words" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."words" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."words" TO "service_role";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."words_translate" TO "anon", "authenticated";

REVOKE ALL ON TABLE "public"."words_translate" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."words_translate" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."words_translate" TO "service_role";
