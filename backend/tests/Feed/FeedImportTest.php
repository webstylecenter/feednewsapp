<?php

declare(strict_types=1);

namespace App\Tests\Feed;

use App\Command\UpdateFeedsCommand;
use App\Feed\Dto\ParsedFeed;
use App\Feed\Dto\ParsedFeedItem;
use App\Feed\Entity\Feed;
use App\Feed\Entity\FeedItem;
use App\Feed\Service\FeedService;
use Doctrine\DBAL\Exception\DriverException;
use Doctrine\ORM\EntityManagerInterface;
use Doctrine\ORM\Tools\SchemaTool;
use PHPUnit\Framework\Attributes\WithEnvironmentVariable;
use Symfony\Bundle\FrameworkBundle\Test\KernelTestCase;
use Symfony\Component\Console\Tester\CommandTester;

#[WithEnvironmentVariable('DATABASE_URL', 'sqlite:///:memory:')]
final class FeedImportTest extends KernelTestCase
{
    private EntityManagerInterface $manager;

    protected function setUp(): void
    {
        self::bootKernel();
        $this->manager = self::getContainer()->get(EntityManagerInterface::class);
        $tool = new SchemaTool($this->manager);
        foreach ($tool->getCreateSchemaSql($this->manager->getMetadataFactory()->getAllMetadata()) as $sql) {
            // SQLite defaults to binary equality. Exercise a case-insensitive GUID column as on production.
            $sql = str_replace('guid VARCHAR(255)', 'guid VARCHAR(255) COLLATE NOCASE', $sql);
            $this->manager->getConnection()->executeStatement($sql);
        }
    }

    public function testImportUsesColumnEqualityForStoredAndIncomingGuids(): void
    {
        $service = self::getContainer()->get(FeedService::class);
        $feed = $this->feed('Security.NL');
        $url = 'https://8.8.8.8/news';
        $original = new FeedItem('Original', null, $feed, 'Datalek+Epilepsiecentrum', $url);
        $this->manager->persist($original);
        $this->manager->flush();

        $parsed = new ParsedFeed('Security.NL', [
            new ParsedFeedItem('Datalek+epilepsiecentrum', 'Renamed', null, $url, null),
            new ParsedFeedItem('Next', 'New', null, $url, null),
            new ParsedFeedItem('NEXT', 'Repeated', null, $url, null),
        ]);

        self::assertSame(1, $service->importParsedFeed($feed, $parsed));
        self::assertSame(0, $service->importParsedFeed($feed, $parsed));
        self::assertSame(2, $service->importParsedFeed($this->feed('Other'), $parsed));
        self::assertSame(
            ['Datalek+Epilepsiecentrum', 'Next'],
            $this->manager->getConnection()->fetchFirstColumn(
                'SELECT guid FROM feed_item WHERE feed_id = ? ORDER BY id',
                [$feed->getId()],
            ),
        );
    }

    public function testFailedImportRollsBackEarlierItemsAndFeedValidators(): void
    {
        $feed = $this->feed('Rollback');
        $feed->setHttpEtag('new-version');
        $connection = $this->manager->getConnection();
        $connection->executeStatement(
            "CREATE TRIGGER reject_item BEFORE INSERT ON feed_item WHEN NEW.guid = 'second'
             BEGIN SELECT RAISE(ABORT, 'rejected second item'); END",
        );
        $url = 'https://8.8.8.8/news';
        $parsed = new ParsedFeed('Rollback', [
            new ParsedFeedItem('first', 'First', null, $url, null),
            new ParsedFeedItem('second', 'Second', null, $url, null),
        ]);

        try {
            self::getContainer()->get(FeedService::class)->importParsedFeed($feed, $parsed);
            self::fail('Expected the second insert to fail.');
        } catch (DriverException $error) {
            self::assertStringContainsString('rejected second item', $error->getMessage());
        }

        self::assertSame(0, $connection->fetchOne('SELECT COUNT(*) FROM feed_item'));
        self::assertNull($connection->fetchOne('SELECT http_etag FROM feed'));
    }

    public function testErrorReportingFailureDoesNotStopTheNextFeed(): void
    {
        $first = $this->feed('First');
        $second = $this->feed('Second');
        $this->manager->getConnection()->executeStatement(sprintf(
            "CREATE TRIGGER reject_first BEFORE INSERT ON feed_error WHEN NEW.feed_id = %d
             BEGIN SELECT RAISE(ABORT, 'reporting failed'); END",
            $first->getId(),
        ));

        $tester = new CommandTester(self::getContainer()->get(UpdateFeedsCommand::class));
        self::assertSame(1, $tester->execute([]));
        self::assertStringContainsString('Private or reserved network addresses are not allowed.', $tester->getDisplay());
        self::assertStringContainsString('reporting failed', $tester->getDisplay());
        self::assertStringContainsString('2 failed feed(s)', $tester->getDisplay());
        self::assertSame($second->getId(), $this->manager->getConnection()->fetchOne('SELECT feed_id FROM feed_error'));
    }

    private function feed(string $name): Feed
    {
        $feed = new Feed(null, $name, '#ffffff', 'https://127.0.0.1/news');
        $this->manager->persist($feed);
        $this->manager->flush();

        return $feed;
    }
}
