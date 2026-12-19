// features/shop/blogs/services/blogService.ts

import { prisma } from '@/lib/prisma'
import {
  CreateBlogInput,
  DeleteBlogInput,
  GetBlogBySlugInput,
  GetBlogBySlugResponse,
  BlogSummary,
  UpdateBlogInput,
} from '../shop.types'

export class BlogService {
  static async fetchBlogsPreview(): Promise<BlogSummary[]> {
    return prisma.blog.findMany()
  }

  static async fetchBlogBySlug(
    input: GetBlogBySlugInput,
  ): Promise<GetBlogBySlugResponse | null> {
    const { slug } = input
    return prisma.blog.findUnique({
      where: { slug },
    })
  }

  static async createBlog(input: CreateBlogInput) {
    const {
      title,
      slug,
      description,
      image,
      author,
      authorImage,
      content,
      authorTitle,
    } = input
    return prisma.blog.create({
      data: {
        title,
        slug,
        description,
        image,
        author,
        authorImage,
        content,
        authorTitle,
      },
    })
  }

  static async updateBlog(input: UpdateBlogInput) {
    const {
      id,
      title,
      slug,
      description,
      image,
      author,
      authorImage,
      content,
      authorTitle,
    } = input

    const data: {
      title?: string
      slug?: string
      description?: string
      image?: string
      author?: string
      authorImage?: string
      content?: string
      authorTitle?: string
    } = {}

    if (title !== undefined) data.title = title
    if (slug !== undefined) data.slug = slug
    if (description !== undefined) data.description = description
    if (image !== undefined) data.image = image
    if (author !== undefined) data.author = author
    if (authorImage !== undefined) data.authorImage = authorImage
    if (content !== undefined) data.content = content
    if (authorTitle !== undefined) data.authorTitle = authorTitle

    return prisma.blog.update({
      where: { id },
      data,
    })
  }

  static async deleteBlog(input: DeleteBlogInput) {
    const { id } = input
    return prisma.blog.delete({
      where: { id },
    })
  }
}
