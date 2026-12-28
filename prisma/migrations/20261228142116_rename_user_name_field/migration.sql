/*
  Warnings:

  - You are about to drop the column `naME` on the `User` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "User" DROP COLUMN "naME",
ADD COLUMN     "name" TEXT;
