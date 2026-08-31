import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AddUserDiscoverSlider1788200000000 implements MigrationInterface {
  name = 'AddUserDiscoverSlider1788200000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "user_discover_slider" ("id" SERIAL NOT NULL, "userId" integer NOT NULL, "sourceSliderId" integer, "type" integer NOT NULL, "order" integer NOT NULL, "isBuiltIn" boolean NOT NULL DEFAULT false, "enabled" boolean NOT NULL DEFAULT true, "title" character varying, "data" character varying, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_user_discover_slider" PRIMARY KEY ("id"), CONSTRAINT "FK_user_discover_slider_user" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE)`
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_user_discover_slider_source" ON "user_discover_slider" ("userId", "sourceSliderId")`
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "user_discover_slider"`);
  }
}
