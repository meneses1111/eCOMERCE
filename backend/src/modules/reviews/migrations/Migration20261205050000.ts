import { Migration } from "@medusajs/framework/mikro-orm/migrations"

export class Migration20261205050000 extends Migration {
  async up(): Promise<void> {
    this.addSql(`create table if not exists "rastro_review" (
      "id" text primary key,
      "order_id" text not null,
      "product_id" text not null,
      "product_title" text not null,
      "rating" integer not null check ("rating" between 1 and 5),
      "comment" text null check (char_length("comment") <= 500),
      "status" text check ("status" in ('pending', 'published', 'rejected')) not null default 'pending',
      "created_at" timestamptz not null default now(),
      "updated_at" timestamptz not null default now(),
      "deleted_at" timestamptz null
    );`)
    this.addSql('create unique index "IDX_rastro_review_order_product" on "rastro_review" ("order_id", "product_id") where "deleted_at" is null;')
    this.addSql('create index "IDX_rastro_review_product_status" on "rastro_review" ("product_id", "status") where "deleted_at" is null;')
    this.addSql('create index "IDX_rastro_review_deleted_at" on "rastro_review" ("deleted_at") where "deleted_at" is null;')
  }

  async down(): Promise<void> {
    this.addSql('drop table if exists "rastro_review";')
  }
}
