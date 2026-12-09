import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { boardImageUrl } from './board-images';
import {
  BoardSizeDto,
  BoardSizeSummaryDto,
} from './dto/board-size-response.dto';

@Injectable()
export class BoardsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAllSizes(): Promise<BoardSizeSummaryDto[]> {
    return this.prisma.boardSize.findMany({
      orderBy: { id: 'asc' },
      select: { id: true, name: true },
    });
  }

  async findSize(id: number): Promise<BoardSizeDto> {
    const size = await this.prisma.boardSize.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        edgeLeft: true,
        edgeRight: true,
        edgeBottom: true,
        edgeTop: true,
        leds: {
          orderBy: { position: 'asc' },
          select: {
            position: true,
            hold: { select: { id: true, holdCode: true, x: true, y: true } },
          },
        },
        images: {
          orderBy: { set: 'asc' },
          select: { set: true, kilterPath: true },
        },
      },
    });
    if (!size) {
      throw new NotFoundException('Board size not found');
    }

    const { leds, images, ...frame } = size;
    return {
      ...frame,
      holds: leds.map(({ position, hold }) => ({
        ...hold,
        ledPosition: position,
      })),
      // Le chemin Kilter devient celui où l'API sert le fichier.
      images: images.map(({ set, kilterPath }) => ({
        set,
        url: boardImageUrl(kilterPath),
      })),
    };
  }
}
