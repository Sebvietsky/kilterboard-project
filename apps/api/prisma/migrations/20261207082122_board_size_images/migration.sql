-- CreateTable
CREATE TABLE "board_size_images" (
    "size_id" INTEGER NOT NULL,
    "set" "HoldSet" NOT NULL,
    "kilter_path" VARCHAR(100) NOT NULL,

    CONSTRAINT "board_size_images_pkey" PRIMARY KEY ("size_id","set")
);

-- AddForeignKey
ALTER TABLE "board_size_images" ADD CONSTRAINT "board_size_images_size_id_fkey" FOREIGN KEY ("size_id") REFERENCES "board_sizes"("id") ON DELETE CASCADE ON UPDATE CASCADE;
