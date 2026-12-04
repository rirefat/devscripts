---
title: 'Contribution Guidelines'
date: null
parent: null
order: 9999
author: null
category: null
section: 'Community'
tags: []
---

We welcome contributions to enhance the functionality and documentation of DevScripts. Please follow these steps to contribute:

1. **Fork the repository on GitHub**

2. **Clone your forked repository:**

   ```bash
   git clone https://github.com/your-username/devscripts.git
   ```

3. **Create a new branch for your feature or bugfix:**

   ```bash
   git checkout -b feature-or-bugfix-name
   ```

4. **Make your changes and commit** them with clear and descriptive messages.

5. **Push your changes to your forked repository:**

   ```bash
   git push origin feature-or-bugfix-name
   ```

6. **Submit a Pull Request** to the main branch of the original repository.

7. **Review process:** Your pull request will be reviewed, and once approved, it will be merged into the main branch.

## Contributing Content

DevScripts aims to provide high-quality, well-structured content that is easy to read and follow. If you're interested in contributing content, please adhere to the following format:

### Content Format

1. **Metadata:** Include YAML frontmatter at the top of your Markdown file in the following format:

   ```yaml
   ---
   title: "Title of the Article"
   date: "YYYY-MM-DD"
   parent: null # or parent document id (e.g., "javascript")
   order: 1
   author: "Your Name"
   category: "web development"
   tags: ["tag1", "tag2", "tag3"]
   ---
   ```

2. **Table of Contents:** Include a table of contents for longer articles to help readers navigate the content easily.

3. **Introduction:** Start with an introduction that provides an overview of the topic and what the reader will learn.

4. **Detailed Sections:** Break down the content into sections with clear headings (`##` and `###`). Use code examples where applicable, and explain them thoroughly.

5. **Conclusion:** Summarize the key points and, if applicable, suggest further reading or next steps.

6. **References:** If you used external sources, cite them at the end of the article.

### Submitting Content

1. **Follow the Content Format:** Ensure your content follows the structure outlined above.

2. **Create a New Branch:**

   ```bash
   git checkout -b add-new-content
   ```

3. **Add Your Content:** Place your Markdown file inside the `docs/` directory.

4. **Commit Your Changes:**

   ```bash
   git commit -m "Add article on [topic]"
   ```

5. **Push Your Branch** and submit a pull request to the main repository.
