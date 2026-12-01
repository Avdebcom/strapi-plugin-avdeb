import type { Schema, Struct } from '@strapi/strapi';

export interface BlocksAvdebProducts extends Struct.ComponentSchema {
  collectionName: 'components_blocks_avdeb_products';
  info: {
    displayName: 'AVDEB products';
    icon: 'store';
  };
  attributes: {
    products: Schema.Attribute.JSON &
      Schema.Attribute.CustomField<'plugin::avdeb.products'>;
  };
}

export interface BlocksRichText extends Struct.ComponentSchema {
  collectionName: 'components_blocks_rich_texts';
  info: {
    displayName: 'Rich text';
    icon: 'align-left';
  };
  attributes: {
    body: Schema.Attribute.Blocks;
  };
}

declare module '@strapi/strapi' {
  export namespace Public {
    export interface ComponentSchemas {
      'blocks.avdeb-products': BlocksAvdebProducts;
      'blocks.rich-text': BlocksRichText;
    }
  }
}
